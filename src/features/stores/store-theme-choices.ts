import {
  OWN_STYLE_FONTS,
  STORE_PRESETS,
  getStorePreset,
  type StorePresetId,
} from "@/styles/store-presets";
import type { StoreTheme } from "./store-theme";

/** The colors "your own" starts with, as drawn in the wireframe. */
const FIRST_PRIMARY = "#1f5c73";
const FIRST_ACCENT = "#e4a11b";

/** What a seller has chosen so far on the style form. */
export type ThemeChoices = {
  style: StorePresetId | "own";
  /** Empty with your own colors. */
  palette: string;
  font: string;
  // Kept while a preset is chosen, so trying one does not lose the seller's own colors.
  primary: string;
  hasAccent: boolean;
  accent: string;
};

/** Switches to a preset, or to your own colors, starting with its first palette and font. */
export function withStyle(choices: ThemeChoices, style: ThemeChoices["style"]): ThemeChoices {
  if (style === "own") return { ...choices, style, palette: "", font: OWN_STYLE_FONTS[0] };
  const { palettes, nameFonts } = getStorePreset(style);
  return {
    ...choices,
    style,
    palette: Object.keys(palettes)[0] ?? "",
    font: nameFonts[0] ?? "",
  };
}

/** Fills in the form from a saved style, or with the first preset if there is none. */
export function toThemeChoices(theme: StoreTheme | null): ThemeChoices {
  const blank: ThemeChoices = {
    style: "own",
    palette: "",
    font: OWN_STYLE_FONTS[0],
    primary: FIRST_PRIMARY,
    hasAccent: true,
    accent: FIRST_ACCENT,
  };
  if (theme?.kind === "own") {
    const { primary, accent, font } = theme;
    return { ...blank, primary, hasAccent: accent !== null, accent: accent ?? FIRST_ACCENT, font };
  }
  if (theme?.kind === "preset") {
    return { ...blank, style: theme.preset, palette: theme.palette, font: theme.font };
  }
  return withStyle(blank, Object.keys(STORE_PRESETS)[0] as StorePresetId);
}

/** Turns the choices into the style to save. The server checks it again. */
export function toStoreTheme(choices: ThemeChoices): StoreTheme {
  const { style, palette, font, primary, hasAccent, accent } = choices;
  if (style !== "own") return { kind: "preset", preset: style, palette, font };
  return {
    kind: "own",
    primary,
    accent: hasAccent ? accent : null,
    font: OWN_STYLE_FONTS.find((name) => name === font) ?? OWN_STYLE_FONTS[0],
  };
}
