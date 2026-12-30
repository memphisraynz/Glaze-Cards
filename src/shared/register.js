/* Registering twice throws, which would take every card down, so skip anything that already exists. */
export const register = (type, element, card, list = 'customCards') => {
  if (customElements.get(type)) return;
  customElements.define(type, element);
  if (card) (window[list] = window[list] || []).push({ type, ...card });
};
