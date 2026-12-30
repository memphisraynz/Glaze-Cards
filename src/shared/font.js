import FONT from './outfit.woff2';
let fontP;
export const loadFont = () =>
  fontP ||
  (fontP = (async () => {
    try {
      const f = new FontFace('GlazeOutfit', `url(${FONT})`, { weight: '400 600' });
      await f.load();
      document.fonts.add(f);
    } catch (e) {}
  })());
