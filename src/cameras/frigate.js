import { HUE } from '../shared/editor.js';
import { cap, uniq, words } from '../shared/util.js';
export const SIGN = new Map(),
  LBL = {
    person: 'Person',
    car: 'Car',
    package: 'Package',
    dog: 'Dog',
    cat: 'Cat',
    bicycle: 'Bike',
    motorcycle: 'Motorbike',
    truck: 'Truck',
    bird: 'Bird',
  };
export const sign = (h, path) => {
  const o = SIGN.get(path);
  if (o && o.t > Date.now()) return o.p;
  const p = h.callWS({ type: 'auth/sign_path', path, expires: 43200 }).then((r) => r.path);
  p.catch(() => SIGN.delete(path));
  SIGN.set(path, { t: Date.now() + 36e6, p });
  return p;
};
export const fc = (h, id) => {
  const a = (h.states[id] || {}).attributes || {};
  return { inst: a.client_id || 'frigate', cam: a.camera_name || id.split('.')[1] };
};
export const what = (v) => {
  const d = v.data || {},
    n = uniq((d.sub_labels || []).filter(Boolean)),
    o = uniq((d.objects || []).map((x) => x.replace('-verified', '')))
      .filter((x) => !(x == 'person' && n.length))
      .map((x) => LBL[x] || cap(x.replace(/_/g, ' ')));
  return n.concat(o.map((x, i) => (i || n.length ? x.toLowerCase() : x))).length
    ? words(n.concat(o.map((x, i) => (i || n.length ? x.toLowerCase() : x))))
    : 'Movement';
};
export const len = (v) => {
  if (!v.end_time) return 'now';
  const s = Math.max(1, Math.round(v.end_time - v.start_time));
  return s < 60 ? s + ' sec' : Math.round(s / 60) + ' min';
};
export const reviews = async (h, cams, x) => {
  const by = {};
  for (const c of cams) {
    const f = fc(h, c.entity);
    (by[f.inst] = by[f.inst] || []).push([f.cam, c]);
  }
  let out = [];
  for (const inst in by) {
    const ask = async (z) => {
        let r = await h.callWS({
          type: 'frigate/reviews/get',
          instance_id: inst,
          cameras: by[inst].map((q) => q[0]),
          ...x,
          ...z,
        });
        if (typeof r == 'string') r = JSON.parse(r);
        if (!Array.isArray(r)) throw new Error('bad reply');
        return r;
      },
      seen = new Set(),
      r = (await Promise.all([ask({ reviewed: false }), ask({ reviewed: true })]))
        .flat()
        .filter((v) => !seen.has(v.id) && seen.add(v.id));
    const m = Object.fromEntries(by[inst]);
    out = out.concat(r.map((v) => ({ ...v, inst, c: m[v.camera] })));
  }
  return out
    .filter((v) => v.c)
    .sort((a, b) => b.start_time - a.start_time)
    .slice(0, x.limit);
};
export const thumb = (h, v) => {
  const d = (v.data?.detections || [])[0];
  return d ? sign(h, `/api/frigate/${v.inst}/thumbnail/${d}`) : Promise.reject();
};
/* each camera's own picture shape, so the viewer has no black bars */
export const AR = new Map(),
  shape = (h, id) => {
    const p = h.states[id]?.attributes.entity_picture;
    if (!AR.has(id) && p) {
      const r = new Promise((k) => {
        const i = new Image();
        i.onload = () => k(i.naturalWidth / i.naturalHeight || 0);
        i.onerror = () => {
          AR.delete(id);
          k(0);
        };
        i.src = p;
      });
      AR.set(id, r);
    }
    return AR.get(id) || Promise.resolve(0);
  };
export const ready = async (id) => {
  if (!customElements.get('ha-camera-stream') && window.loadCardHelpers) {
    const k = await window.loadCardHelpers();
    k.createCardElement({ type: 'picture-entity', entity: id, camera_view: 'live' });
  }
  await Promise.race([
    customElements.whenDefined('ha-camera-stream'),
    new Promise((r, j) => setTimeout(() => j(new Error('no player')), 12000)),
  ]);
};
export const normCams = (l) =>
  (l || [])
    .map((c, i) => (typeof c == 'string' ? { entity: c } : c))
    .filter((c) => c && c.entity)
    .map((c, i) => ({ ...c, color: HUE.includes(c.color) ? c.color : HUE[i % 5] }));
export const nm = (h, c) => c.name || h.states[c.entity]?.attributes.friendly_name || c.entity;
