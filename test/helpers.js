/* globals CFG, ST */
window.calls = [];
window.infos = [];
addEventListener('hass-more-info', (e) => infos.push(e.detail.entityId));
const mk = (l, x, mod, o, wd, ht) => {
  const w = document.createElement('div');
  w.className = 'w';
  w.style.left = x + 'px';
  if (wd) w.style.width = wd + 'px';
  w.innerHTML = '<header>' + l + '</header><div></div>';
  document.body.append(w);
  const c = document.createElement('glaze-home-card');
  c.setConfig({ ...CFG, layout: l });
  const s = structuredClone(ST);
  mod && mod(s);
  const h = () => ({
    states: s,
    callService: async (d, sv, data, t) => {
      calls.push([d + '.' + sv, data, t && t.entity_id]);
    },
  });
  c.push = () => {
    for (const k in s) s[k].last_updated = Math.random();
    c.hass = h();
  };
  w.lastChild.append(c);
  c.push();
  if (o) {
    c.open = o;
    c.draw(1);
  }
  return c;
};
const all = (s) => {
  for (const k in s) {
    const d = k.split('.')[0];
    if (d == 'light') {
      s[k].state = 'on';
      s[k].attributes.brightness = 150;
    }
    if (d == 'fan') {
      s[k].state = 'on';
      s[k].attributes.percentage = 60;
    }
    if (d == 'climate') s[k].state = 'cool';
  }
  s['cover.gate'].state = 'open';
  s['switch.pump'].state = 'on';
  s['input_boolean.washing_machine_visible'].state = 'on';
  s['select.washer_state'].state = 'device_state_running';
  s['sensor.bin_recycling'].state = 'on';
};
