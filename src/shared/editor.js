export const EN = (d) => ({ entity: { filter: { domain: d } } }),
  F = (name, selector, label, required) => ({ name, selector, label, required: !!required }),
  form = (schema) => ({ schema, computeLabel: (x) => x.label || x.title || x.name });
export const COL = [
  ['teal', 'Coral'],
  ['amber', 'Violet'],
  ['plum', 'Lilac'],
  ['green', 'Peach'],
  ['blue', 'Pale lavender'],
  ['sky', 'Sky blue'],
].map(([value, label]) => ({ value, label }));
export const HUE = ['teal', 'amber', 'plum', 'green', 'blue'];
