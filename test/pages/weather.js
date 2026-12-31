(async () => {
  const o = [],
    W = (ms) => new Promise((r) => setTimeout(r, ms)),
    ck = (n, a) => o.push((a ? 'ok ' : 'FAIL ') + n);
  try {
    const main = document.createElement('home-assistant-main');
    main.style.cssText = 'display:block;min-height:100vh;background:var(--primary-background-color)';
    document.body.append(main);
    const dark = !location.hash.includes('light'),
      fail = {},
      un = [];
    const H = {
      states: D.s,
      themes: { darkMode: dark },
      locale: { language: 'en-GB', time_format: '12' },
      config: { time_zone: 'Asia/Tokyo' },
      connection: {
        subscribeMessage: async (cb, m) => {
          if (fail[m.forecast_type]) throw new Error('x');
          setTimeout(() => cb({ forecast: D[m.forecast_type] }), 5);
          return () => un.push(m.forecast_type);
        },
      },
    };
    const wide = innerWidth > 900,
      col = () => {
        const d = document.createElement('div');
        d.style.cssText = `width:${wide ? 500 : innerWidth - 16}px;padding:8px;display:${wide ? 'inline-grid' : 'grid'};gap:8px;vertical-align:top;box-sizing:border-box`;
        main.append(d);
        return d;
      };
    const c1 = col(),
      c2 = wide ? col() : c1;
    const mk = (t, c, p) => {
      const e = document.createElement(t);
      e.setConfig(Object.freeze(c));
      e.hass = H;
      p.append(e);
      return e;
    };
    const a = mk('glaze-weather-card', { entity: 'weather.home_hourly', daily: 'weather.home', color: 'sky' }, c1),
      b = mk('glaze-hours-card', { entity: 'weather.home_hourly' }, c1),
      c = mk('glaze-days-card', { entity: 'weather.home' }, c2);
    await W(700);
    const Q = (e, s) => [...e.shadowRoot.querySelectorAll(s)],
      hd = () => Q(b, '.hdr b')[0].textContent;
    ck('all icons', !window.bad);
    ck('now ' + Q(a, '.big')[0].textContent, /^\d+°$/.test(Q(a, '.big')[0].textContent));
    ck('hours ' + Q(b, '.hr').length, Q(b, '.hr').length > 24);
    ck('now matches card', Q(b, '.hr .v')[0].textContent == Q(a, '.big')[0].textContent);
    ck('starts now', Q(b, '.hr .t')[0].textContent == 'Now');
    ck('days ' + Q(c, '.dy').length, Q(c, '.dy').length >= 6 && Q(c, '.dy b')[0].textContent == 'Today');
    ck(
      'no null text',
      ![a, b, c].some((e) => /null|NaN|undefined/.test(e.shadowRoot.querySelector('.cm').textContent)),
    );
    Q(c, '.dy')[2].click();
    await W(1200);
    ck('day tap moves hours: ' + hd(), hd() != 'Today' && hd() != 'Tomorrow');
    const x = Q(b, '.strip')[0].scrollLeft;
    b.k = null;
    b.draw();
    ck('keeps place on refresh', Math.abs(Q(b, '.strip')[0].scrollLeft - x) < 54);
    Q(b, '[data-b="-1"]')[0].click();
    await W(1200);
    ck('back a day: ' + hd(), hd() == 'Tomorrow');
    Q(c, '.dy')[0].click();
    await W(1200);
    ck('today again', hd() == 'Today' && Q(b, '[data-b="-1"]')[0].disabled);
    for (const e of [a, b, c]) {
      const r = e.getBoundingClientRect(),
        z = Q(e, '.now *,.dy *,.hdr *').filter((n) => {
          const q = n.getBoundingClientRect();
          return (
            q.right > r.right + 1 ||
            r.width > (wide ? 484 : innerWidth - 32) + 1 ||
            (n.scrollWidth > n.clientWidth + 2 && n.clientWidth)
          );
        });
      ck('fits ' + e.localName + ' h' + Math.round(r.height) + z.map((n) => n.className + n.textContent), !z.length);
    }
    b.remove();
    await W(20);
    ck('stops listening', un.includes('hourly'));
    c1.insertBefore(b, a.nextSibling);
    await W(300);
    ck('comes back', Q(b, '.hr').length > 24);
    const ha = document.createElement('home-assistant');
    ha.hass = H;
    document.body.append(ha);
    const mi = [];
    ha.addEventListener('hass-more-info', (e) => mi.push(e.detail.entityId));
    const G = () => document.querySelector('glaze-weather-pop'),
      op = async () => {
        b.dispatchEvent(
          new CustomEvent('ll-custom', {
            bubbles: true,
            composed: true,
            detail: {
              action: 'fire-dom-event',
              glaze_weather: { entity: 'weather.home_hourly', daily: 'weather.home' },
            },
          }),
        );
        await W(700);
      };
    if (innerWidth < 1000) {
      op();
      const tops = [];
      for (let i = 0; i < 4; i++) {
        await new Promise(requestAnimationFrame);
        tops.push(Math.round(G().shadowRoot.querySelector('.pop').getBoundingClientRect().top));
      }
      ck('slides from the very bottom ' + tops, tops[0] > innerHeight - 40);
      await W(700);
      G().remove();
    }
    await op();
    let g = G(),
      pp = g.shadowRoot.querySelector('.pop');
    const K = (x) => g.shadowRoot.querySelector(x);
    ck('popup opens', K('dialog').open && Q(K('glaze-days-card'), '.dy').length >= 6);
    {
      const r = pp.getBoundingClientRect();
      ck(
        'popup box ' +
          [r.left, r.top, r.width, r.height].map(Math.round) +
          ' scroll ' +
          (pp.scrollHeight - pp.clientHeight),
        r.right <= innerWidth &&
          r.top >= (innerWidth < 1000 ? 56 : 28) &&
          (innerWidth < 1000 || pp.scrollHeight <= pp.clientHeight + 1) &&
          pp.scrollWidth <= pp.clientWidth,
      );
    }
    Q(K('glaze-days-card'), '.dy')[2].click();
    await W(1200);
    ck('popup day tap', Q(K('glaze-hours-card'), '.hdr b')[0].textContent != 'Today');
    Q(K('glaze-weather-card'), '.now')[0].click();
    await W(50);
    ck('details closes it and opens HA info', !G() && mi[0] == 'weather.home_hourly');
    await op();
    g = G();
    K('button[data-x]').click();
    ck('close', !G());
    await op();
    g = G();
    K('.veil').click();
    ck('tap outside closes', !G());
    await op();
    g = G();
    K('dialog').close();
    await W(50);
    ck('back/escape closes', !G());
    window.dispatchEvent(new CustomEvent('ll-custom', { detail: { other: 1 } }));
    ck('ignores others', !G());
    {
      const w = mk('glaze-warnings-card', { entity: 'sensor.home_warnings' }, c1),
        bg = mk('glaze-warning-badge', { entity: 'sensor.home_warnings', weather: 'weather.home_hourly' }, c1),
        names = () => Q(w, '.wn b').map((n) => n.textContent),
        set = (l) => {
          H.states = { ...D.s, 'sensor.home_warnings': { state: '1', attributes: l ? { warnings: l } : {} } };
          w.hass = bg.hass = H;
        },
        W5 = D.s['sensor.home_warnings'].attributes.warnings;
      await W(50);
      ck('warnings ' + names(), names().join() == 'Heatwave,Severe thunderstorm,Marine wind');
      ck('level ' + Q(w, '.s')[0].textContent, Q(w, '.s')[0].textContent == 'Severe, 2 hr ago');
      ck('phenomena', Q(w, '.s')[1].textContent.startsWith('Damaging winds and heavy rainfall, 2'));
      ck(
        'badge ' + Q(bg, 'button > span')[0].textContent,
        Q(bg, 'button > span')[0].textContent == 'Heatwave +1' && !bg.hidden,
      );
      const wd = () => Q(w, '.wn').map((n) => n.offsetWidth / w.offsetWidth);
      ck(
        'half width ' + wd(),
        wd().every((x) => x > 0.45 && x < 0.5),
      );
      Q(w, '[data-w]')[0].click();
      ck('open one is full width', wd()[0] == 1 && wd()[1] < 0.5);
      ck('opens', /Sampleton/.test(Q(w, '.wt')[0].textContent) && !Q(w, '.wt b').length);
      ck('advice link', Q(w, '.wt a')[0].href == 'https://example.com/heat');
      w.k = null;
      w.draw();
      ck('stays open', Q(w, '.wt').length == 1);
      Q(w, '[data-w]')[0].click();
      ck('closes', !Q(w, '.wt').length);
      for (const i of [0, 1, 2]) {
        Q(w, '[data-w]')[i].click();
        const t = Q(w, '.wn').map((n) => n.getBoundingClientRect()),
          rest = t.filter((_, j) => j != i);
        ck(
          `opening warning ${i + 1} puts the others below, side by side`,
          rest.every((x) => x.top >= t[i].bottom) && rest[0].top == rest[1].top,
        );
        Q(w, '[data-w]')[i].click();
      }
      set([W5[0]]);
      ck('marine only: card, no badge', names().length == 1 && bg.hidden && !w.hidden);
      set([W5[3], W5[4]]);
      ck('cancelled and expired hidden', w.hidden && bg.hidden && !w.offsetHeight && !bg.offsetHeight);
      set(null);
      ck('sensor offline hidden', w.hidden && bg.hidden);
      bg.preview = true;
      ck('visible while editing', !bg.hidden && Q(bg, 'button > span')[0].textContent == 'No warnings');
      bg.preview = false;
      set(W5);
      ck('comes back', !w.hidden && !bg.hidden);
      bg.b.click();
      await W(500);
      g = G();
      ck(
        'badge opens popup with warnings',
        Q(K('glaze-warnings-card'), '.wn').length == 3 && K('.l').children[1].localName == 'glaze-warnings-card',
      );
      ck('warnings fit', pp && K('.pop').scrollWidth <= K('.pop').clientWidth);
      K('button[data-x]').click();
      w.remove();
      bg.remove();
    }
    fail.daily = 1;
    const z = mk('glaze-days-card', { entity: 'weather.home' }, c2);
    await W(30);
    ck('error shown', /Can’t load/.test(z.shadowRoot.textContent));
    z.remove();
    await op();
  } catch (e) {
    o.push('ERR ' + e.stack);
  }
  document.title = 'T:' + o.join(' | ');
})();
