import type { StoreFontId } from "./store-font-names";

/** The five colors a store is drawn with. */
export type StoreColors = {
  /** Fills the header and the featured section. */
  header: string;
  headerText: string;
  page: string;
  text: string;
  /** Decoration only, for bands and frames. Many accents are too faint for text. */
  accent: string;
};

type StorePalette = { label: string; colors: StoreColors };

type StorePreset = {
  label: string;
  palettes: Record<string, StorePalette>;
  /** The fonts to choose from for the store's name. */
  nameFonts: readonly StoreFontId[];
  /** Used for everything else in the store. */
  bodyFont: StoreFontId;
};

/**
 * The era presets, with the values drawn in docs/wireframes/Theme.dc.html. The first
 * palette and font are the ones a preset starts with. Bands and frames are drawn in
 * store-themes.css. The ids are saved with each store, so do not rename them.
 */
export const STORE_PRESETS = {
  western: {
    label: "Western",
    palettes: {
      saddle: {
        label: "Saddle",
        colors: { header: "#4a2416", headerText: "#f6e3c1", page: "#f6e9d2", text: "#2e1a10", accent: "#a4431f" },
      },
      denim: {
        label: "Denim",
        colors: { header: "#1f3552", headerText: "#f3e7cf", page: "#f1ece0", text: "#16243a", accent: "#a23b2a" },
      },
      "black-hat": {
        label: "Black hat",
        colors: { header: "#15110f", headerText: "#e8c27a", page: "#efe6d8", text: "#15110f", accent: "#8a5a1e" },
      },
    },
    nameFonts: ["rye", "sancreek", "zilla-slab"],
    bodyFont: "zilla-slab",
  },
  desert: {
    label: "Desert",
    palettes: {
      terracotta: {
        label: "Terracotta",
        colors: { header: "#9a4a32", headerText: "#fff4e6", page: "#f3e3cf", text: "#40241a", accent: "#5f7a61" },
      },
      dusk: {
        label: "Dusk",
        colors: { header: "#4a3458", headerText: "#ffdcc2", page: "#f8e6dc", text: "#33213f", accent: "#c4623f" },
      },
      sage: {
        label: "Sage",
        colors: { header: "#c9d3c0", headerText: "#26301f", page: "#f4f1e8", text: "#26301f", accent: "#b5653b" },
      },
    },
    nameFonts: ["josefin-sans", "playfair-display", "alfa-slab-one"],
    bodyFont: "josefin-sans",
  },
  y2k: {
    label: "Y2K",
    palettes: {
      "baby-blue": {
        label: "Baby blue",
        colors: { header: "#c9d7ff", headerText: "#1a1f5c", page: "#f4f6ff", text: "#1a1f5c", accent: "#d946c4" },
      },
      lime: {
        label: "Lime",
        colors: { header: "#d7f75b", headerText: "#1e2a10", page: "#fbffe9", text: "#1e2a10", accent: "#ff4fa3" },
      },
      silver: {
        label: "Silver",
        colors: { header: "#d9dce3", headerText: "#15171f", page: "#f5f6f8", text: "#15171f", accent: "#2f6bff" },
      },
    },
    nameFonts: ["orbitron", "comfortaa", "silkscreen"],
    bodyFont: "space-grotesk",
  },
  goth: {
    label: "Goth",
    palettes: {
      oxblood: {
        label: "Oxblood",
        colors: { header: "#0d0b10", headerText: "#e9e2ef", page: "#17131c", text: "#e9e2ef", accent: "#8e1b3a" },
      },
      violet: {
        label: "Violet",
        colors: { header: "#1b1029", headerText: "#d9c8ff", page: "#120c1b", text: "#ede6fa", accent: "#6b3fa0" },
      },
      bone: {
        label: "Bone",
        colors: { header: "#111111", headerText: "#ede6d6", page: "#ede6d6", text: "#171411", accent: "#5a0f1c" },
      },
    },
    nameFonts: ["pirata-one", "cinzel-decorative", "eb-garamond"],
    bodyFont: "eb-garamond",
  },
  grunge: {
    label: "Grunge",
    palettes: {
      flannel: {
        label: "Flannel",
        colors: { header: "#3a1e1e", headerText: "#e8e0d0", page: "#d9d4c7", text: "#1c1a17", accent: "#7a2e2e" },
      },
      garage: {
        label: "Garage",
        colors: { header: "#23261f", headerText: "#d6dec2", page: "#cfcfc4", text: "#181a15", accent: "#59612f" },
      },
      xerox: {
        label: "Xerox",
        colors: { header: "#111111", headerText: "#ffffff", page: "#dcdcdc", text: "#111111", accent: "#555555" },
      },
    },
    nameFonts: ["special-elite", "rubik-dirt", "anton"],
    bodyFont: "courier-prime",
  },
} as const satisfies Record<string, StorePreset>;

export type StorePresetId = keyof typeof STORE_PRESETS;

/** Returns a preset with its palettes open to lookup by any text, such as saved data. */
export function getStorePreset(id: StorePresetId): StorePreset {
  return STORE_PRESETS[id];
}

/** The fonts to choose from with your own colors. */
export const OWN_STYLE_FONTS = [
  "jost",
  "playfair-display",
  "fraunces",
  "josefin-sans",
  "anton",
  "righteous",
  "shrikhand",
  "rye",
  "pirata-one",
  "special-elite",
  "pacifico",
  "space-grotesk",
] as const satisfies readonly StoreFontId[];

/** Used for everything but the store's name with your own colors. */
export const OWN_STYLE_BODY_FONT: StoreFontId = "jost";
/** The page text with your own colors. It stays readable on the palest tint of any color. */
export const OWN_STYLE_TEXT = "#111111";

/** A store whose seller has not picked a style yet: plain black and white. */
export const PLAIN_STORE_COLORS: StoreColors = {
  header: "#111111",
  headerText: "#ffffff",
  page: "#ffffff",
  text: "#111111",
  accent: "#111111",
};
