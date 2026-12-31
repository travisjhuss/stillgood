import { z } from "zod";
import type { StoreFontId } from "@/styles/store-font-names";
import {
  OWN_STYLE_BODY_FONT,
  OWN_STYLE_FONTS,
  OWN_STYLE_TEXT,
  PLAIN_STORE_COLORS,
  STORE_PRESETS,
  getStorePreset,
  type StoreColors,
  type StorePresetId,
} from "@/styles/store-presets";
import { HEX_COLOR_PATTERN, pickTextColor, tintWhite } from "./color-contrast";

/** How much of the seller's primary color shows in the page behind their items. */
const PAGE_TINT = 0.07;

const PRESET_IDS = Object.keys(STORE_PRESETS) as [StorePresetId, ...StorePresetId[]];

const hexColor = z.string().regex(HEX_COLOR_PATTERN, "Pick a color.").toLowerCase();

const presetThemeSchema = z
  .object({
    kind: z.literal("preset"),
    preset: z.enum(PRESET_IDS),
    palette: z.string(),
    font: z.string(),
  })
  .refine(({ preset, palette }) => Object.hasOwn(STORE_PRESETS[preset].palettes, palette))
  .refine(({ preset, font }) => getStorePreset(preset).nameFonts.some((name) => name === font));

const ownThemeSchema = z.object({
  kind: z.literal("own"),
  primary: hexColor,
  /** Null uses the primary color for accents too. */
  accent: hexColor.nullable(),
  font: z.enum(OWN_STYLE_FONTS),
});

/**
 * Checks a store's style. It holds the names of a preset's palette and font, not
 * their values, so improving a preset updates every store that uses it.
 */
export const storeThemeSchema = z.union([presetThemeSchema, ownThemeSchema]);

export type StoreTheme = z.output<typeof storeThemeSchema>;

/** Reads a saved style. Returns null if there is none, or it no longer makes sense. */
export function parseStoreTheme(saved: unknown): StoreTheme | null {
  return storeThemeSchema.safeParse(saved).data ?? null;
}

/** Everything needed to draw a store. */
export type StoreLook = {
  /** Chooses the band and photo frames in store-themes.css. */
  shape: StorePresetId | "own";
  colors: StoreColors;
  nameFont: StoreFontId;
  bodyFont: StoreFontId;
};

/** Works out the colors and fonts of a style. Without one, a store is plain black and white. */
export function resolveStoreLook(theme: StoreTheme | null): StoreLook {
  if (theme?.kind === "preset") {
    const preset = getStorePreset(theme.preset);
    const nameFont = preset.nameFonts.find((font) => font === theme.font);
    const colors = preset.palettes[theme.palette]?.colors;
    if (nameFont && colors) {
      return { shape: theme.preset, colors, nameFont, bodyFont: preset.bodyFont };
    }
  }
  if (theme?.kind === "own") {
    const { primary, accent, font } = theme;
    const colors = {
      header: primary,
      headerText: pickTextColor(primary),
      page: tintWhite(primary, PAGE_TINT),
      text: OWN_STYLE_TEXT,
      accent: accent ?? primary,
    };
    return { shape: "own", colors, nameFont: font, bodyFont: OWN_STYLE_BODY_FONT };
  }
  return {
    shape: "own",
    colors: PLAIN_STORE_COLORS,
    nameFont: OWN_STYLE_BODY_FONT,
    bodyFont: OWN_STYLE_BODY_FONT,
  };
}
