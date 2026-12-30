/* page colours that belong to the room palette; only while a view with these cards is on screen */
export const Skin = {
  els: new Set(),
  keys: [],
  pal(d) {
    const [g, s, t, u, l] = d
      ? ['#2a1f45', '#3a2d5c', '#f3ecff', '#c3b6de', '#ffffff14']
      : ['#cfe3f5', '#eef5fc', '#1d1430', '#51486b', '#1d14301f'];
    return {
      '--primary-background-color': g,
      '--lovelace-background': g,
      '--app-header-background-color': g,
      '--app-header-text-color': t,
      '--app-header-edit-background-color': s,
      '--app-header-edit-text-color': t,
      '--app-header-border-bottom': 'none',
      '--sidebar-background-color': g,
      '--sidebar-text-color': t,
      '--sidebar-icon-color': u,
      '--card-background-color': s,
      '--ha-card-background': s,
      '--ha-card-border-color': 'transparent',
      '--primary-text-color': t,
      '--secondary-text-color': u,
      '--divider-color': l,
    };
  },
  main(e) {
    for (let n = e; n; n = n.parentNode || n.host) {
      if (n.localName == 'home-assistant-main') return n;
      if (/dialog/.test(n.localName || '')) return null;
    }
    return null;
  },
  add(e) {
    const m = this.main(e);
    if (!m) return;
    this.els.add(e);
    this.m = m;
    clearTimeout(this.t);
    this.paint(e._h);
  },
  del(e) {
    if (!this.els.delete(e) || this.els.size) return;
    clearTimeout(this.t);
    this.t = setTimeout(() => {
      if (!this.els.size) this.clear();
    }, 60);
  },
  paint(h) {
    if (!this.m || !h) return;
    const d = h.themes?.darkMode !== false;
    if (this.on === d) return;
    if (this.on === undefined)
      this.old = Object.fromEntries(Object.keys(this.pal(d)).map((k) => [k, this.m.style.getPropertyValue(k)]));
    this.on = d;
    for (const [k, v] of Object.entries(this.pal(d))) this.m.style.setProperty(k, v);
  },
  clear() {
    if (this.on === undefined) return;
    for (const k in this.old) this.old[k] ? this.m.style.setProperty(k, this.old[k]) : this.m.style.removeProperty(k);
    this.on = undefined;
  },
};
