/**
 * The set list of store fonts and their names. Kept apart from store-fonts.ts, which
 * loads the font files and so only works inside Next.js. The ids are saved with each
 * store, so do not rename them.
 */
export const STORE_FONT_NAMES = {
  "alfa-slab-one": "Alfa Slab One",
  anton: "Anton",
  "cinzel-decorative": "Cinzel Decorative",
  comfortaa: "Comfortaa",
  "courier-prime": "Courier Prime",
  "eb-garamond": "EB Garamond",
  fraunces: "Fraunces",
  "josefin-sans": "Josefin Sans",
  jost: "Jost",
  orbitron: "Orbitron",
  pacifico: "Pacifico",
  "pirata-one": "Pirata One",
  "playfair-display": "Playfair Display",
  righteous: "Righteous",
  "rubik-dirt": "Rubik Dirt",
  rye: "Rye",
  sancreek: "Sancreek",
  shrikhand: "Shrikhand",
  silkscreen: "Silkscreen",
  "space-grotesk": "Space Grotesk",
  "special-elite": "Special Elite",
  "zilla-slab": "Zilla Slab",
} as const;

export type StoreFontId = keyof typeof STORE_FONT_NAMES;
