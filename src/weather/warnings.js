/* Reads the warnings list from the Bureau of Meteorology integration's warnings sensor. */
const MARINE = /marine|surf|coastal_waters/,
  LEVEL = { EXT: 'Extreme', SEV: 'Severe' };
const time = (w, a, b) => Date.parse(w[a] || w[b] || '') || 0;
/* an update can cancel some areas and keep others, and is then marked cancelled while still in force elsewhere */
const over = (w, now) => {
  const c = w.severity_code || [],
    end = time(w, 'expires_datetime_utc', 'expiry_time');
  return (
    w.issue_type == 'Cancel' ||
    (c.length ? c.every((x) => x == 'CAN') : w.phase == 'cancelled') ||
    (end > 0 && end <= now)
  );
};
const lower = (s) => s[0] + s.slice(1).toLowerCase();
export const active = (state, now = Date.now()) => {
  const l = state?.attributes?.warnings;
  return (Array.isArray(l) ? l : [])
    .filter((w) => w && !over(w, now))
    .map((w) => {
      const c = w.severity_code || [],
        lv = ['SEV', 'EXT'].filter((x) => c.includes(x)),
        what = String(w.phenomena_summary || '')
          .replace(/^for /i, '')
          .trim(),
        area = [w.area_summary || w.sub_title].flat().filter(Boolean).join('\n');
      return {
        id: String(w.id || w.title),
        name: lower(String(w.short_title || w.title || 'Weather warning')),
        icon: w.icon || 'alert',
        marine: MARINE.test(w.type || ''),
        rank: lv.length ? (lv.includes('EXT') ? 2 : 1) : 0,
        level: what ? lower(what) : lv.length > 1 ? 'Severe to extreme' : LEVEL[lv[0]] || '',
        issued: time(w, 'issue_datetime_utc', 'issue_time') / 1000,
        text: [
          w.validity_period,
          w.summary || area,
          String(w.details || '').replace(/^for the following areas:\s*(?=for the following areas:)/i, ''),
          w.safety_advice,
          w.next_issue,
        ].filter(Boolean),
        url: /^https:\/\//.test(w.warning_url || '') ? w.warning_url : '',
      };
    })
    .sort((a, b) => a.marine - b.marine || b.rank - a.rank || b.issued - a.issued);
};
/* Home Assistant leaves no gap for a card or badge that is hidden and says so */
export const hide = (el, off, kind) => {
  if (el.hidden === off) return;
  el.hidden = off;
  el.dispatchEvent(new CustomEvent(kind + '-visibility-changed', { detail: { value: !off }, bubbles: true }));
};
export const isWarnings = (h) =>
  Object.keys(h?.states || {}).find((e) => e.startsWith('sensor.') && Array.isArray(h.states[e].attributes.warnings)) ||
  '';
