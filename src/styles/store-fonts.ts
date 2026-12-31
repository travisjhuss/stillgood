import {
  Alfa_Slab_One,
  Anton,
  Cinzel_Decorative,
  Comfortaa,
  Courier_Prime,
  EB_Garamond,
  Fraunces,
  Josefin_Sans,
  Orbitron,
  Pacifico,
  Pirata_One,
  Playfair_Display,
  Righteous,
  Rubik_Dirt,
  Rye,
  Sancreek,
  Shrikhand,
  Silkscreen,
  Space_Grotesk,
  Special_Elite,
  Zilla_Slab,
} from "next/font/google";
import type { StoreFontId } from "./store-font-names";

// Next.js downloads these at build time and serves them from our own site. Nothing is
// preloaded, so a visitor's browser only fetches the one or two fonts a store uses.
// Next.js reads these calls while building, so each one has to be written out in full.
const alfaSlabOne = Alfa_Slab_One({ weight: "400", preload: false });
const anton = Anton({ weight: "400", preload: false });
const cinzelDecorative = Cinzel_Decorative({ weight: "400", preload: false });
const comfortaa = Comfortaa({ preload: false });
const courierPrime = Courier_Prime({ weight: ["400", "700"], preload: false });
const ebGaramond = EB_Garamond({ preload: false });
const fraunces = Fraunces({ preload: false });
const josefinSans = Josefin_Sans({ preload: false });
const orbitron = Orbitron({ preload: false });
const pacifico = Pacifico({ weight: "400", preload: false });
const pirataOne = Pirata_One({ weight: "400", preload: false });
const playfairDisplay = Playfair_Display({ preload: false });
const righteous = Righteous({ weight: "400", preload: false });
const rubikDirt = Rubik_Dirt({ weight: "400", preload: false });
const rye = Rye({ weight: "400", preload: false });
const sancreek = Sancreek({ weight: "400", preload: false });
const shrikhand = Shrikhand({ weight: "400", preload: false });
const silkscreen = Silkscreen({ weight: "400", preload: false });
const spaceGrotesk = Space_Grotesk({ preload: false });
const specialElite = Special_Elite({ weight: "400", preload: false });
const zillaSlab = Zilla_Slab({ weight: ["400", "700"], preload: false });

/** The CSS font-family value of every store font. */
export const STORE_FONT_FAMILIES: Record<StoreFontId, string> = {
  "alfa-slab-one": alfaSlabOne.style.fontFamily,
  anton: anton.style.fontFamily,
  "cinzel-decorative": cinzelDecorative.style.fontFamily,
  comfortaa: comfortaa.style.fontFamily,
  "courier-prime": courierPrime.style.fontFamily,
  "eb-garamond": ebGaramond.style.fontFamily,
  fraunces: fraunces.style.fontFamily,
  "josefin-sans": josefinSans.style.fontFamily,
  // The marketplace font, already loaded by the root layout.
  jost: "var(--font-jost), sans-serif",
  orbitron: orbitron.style.fontFamily,
  pacifico: pacifico.style.fontFamily,
  "pirata-one": pirataOne.style.fontFamily,
  "playfair-display": playfairDisplay.style.fontFamily,
  righteous: righteous.style.fontFamily,
  "rubik-dirt": rubikDirt.style.fontFamily,
  rye: rye.style.fontFamily,
  sancreek: sancreek.style.fontFamily,
  shrikhand: shrikhand.style.fontFamily,
  silkscreen: silkscreen.style.fontFamily,
  "space-grotesk": spaceGrotesk.style.fontFamily,
  "special-elite": specialElite.style.fontFamily,
  "zilla-slab": zillaSlab.style.fontFamily,
};

/** Shrinks a store's name in the widest fonts, so long words fit on a phone. */
const WIDE_FONT_SCALE = 0.7;
const WIDE_FONTS: ReadonlySet<StoreFontId> = new Set([
  "alfa-slab-one",
  "cinzel-decorative",
  "orbitron",
  "silkscreen",
]);

/** Returns how much of the normal size a store's name is shown at. */
export function getNameScale(font: StoreFontId): number {
  return WIDE_FONTS.has(font) ? WIDE_FONT_SCALE : 1;
}
