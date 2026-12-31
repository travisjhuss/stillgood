import { describe, expect, it } from "vitest";
import { STORE_PRESETS, getStorePreset, type StorePresetId } from "@/styles/store-presets";
import { MIN_TEXT_CONTRAST, measureContrast } from "./color-contrast";
import { parseStoreTheme, resolveStoreLook, type StoreLook, type StoreTheme } from "./store-theme";

const PRESET_IDS = Object.keys(STORE_PRESETS) as StorePresetId[];
const PRESET_THEMES = PRESET_IDS.flatMap((preset) => {
  const { palettes, nameFonts } = getStorePreset(preset);
  return Object.keys(palettes).flatMap((palette) =>
    nameFonts.map((font): StoreTheme => ({ kind: "preset", preset, palette, font })),
  );
});

/** Every mix of 16 steps of red, green and blue: 4,096 colors. */
const STEPS = Array.from({ length: 16 }, (_, step) => (step * 17).toString(16).padStart(2, "0"));
const SAMPLE_COLORS = STEPS.flatMap((red) =>
  STEPS.flatMap((green) => STEPS.map((blue) => `#${red}${green}${blue}`)),
);

const ownTheme = (primary: string, accent: string | null = null): StoreTheme => ({
  kind: "own",
  primary,
  accent,
  font: "jost",
});

function findLowestContrast({ colors }: StoreLook): number {
  return Math.min(
    measureContrast(colors.headerText, colors.header),
    measureContrast(colors.text, colors.page),
  );
}

describe("readable text", () => {
  it("measures contrast the way WCAG does", () => {
    expect(measureContrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect(measureContrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect(measureContrast("#ffffff", "#ffffff")).toBe(1);
  });

  it.each(PRESET_THEMES)("passes for $preset, $palette with $font", (theme) => {
    expect(findLowestContrast(resolveStoreLook(theme))).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it("passes for any color a seller picks", () => {
    const unreadable = SAMPLE_COLORS.filter(
      (color) => findLowestContrast(resolveStoreLook(ownTheme(color))) < MIN_TEXT_CONTRAST,
    );
    expect(unreadable).toEqual([]);
  });

  it("passes for a store without a style", () => {
    expect(findLowestContrast(resolveStoreLook(null))).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it("puts white text on dark colors and black on light ones", () => {
    expect(resolveStoreLook(ownTheme("#1f5c73")).colors.headerText).toBe("#ffffff");
    expect(resolveStoreLook(ownTheme("#ffe14d")).colors.headerText).toBe("#000000");
  });
});

describe("your own colors", () => {
  it("uses the accent when there is one, and the primary color when not", () => {
    expect(resolveStoreLook(ownTheme("#1f5c73", "#e4a11b")).colors.accent).toBe("#e4a11b");
    expect(resolveStoreLook(ownTheme("#1f5c73")).colors.accent).toBe("#1f5c73");
  });
});

describe("saved styles", () => {
  it("offers five presets, each with three palettes and three fonts", () => {
    expect(PRESET_IDS).toEqual(["western", "desert", "y2k", "goth", "grunge"]);
    expect(PRESET_THEMES).toHaveLength(5 * 3 * 3);
    for (const theme of PRESET_THEMES) expect(parseStoreTheme(theme)).toEqual(theme);
  });

  it.each([
    ["nothing", null],
    ["an unknown preset", { kind: "preset", preset: "disco", palette: "saddle", font: "rye" }],
    ["another preset's palette", { kind: "preset", preset: "goth", palette: "saddle", font: "pirata-one" }],
    ["another preset's font", { kind: "preset", preset: "goth", palette: "bone", font: "rye" }],
    ["a palette name that every object has", { kind: "preset", preset: "goth", palette: "toString", font: "pirata-one" }],
    ["a font outside the set list", { ...ownTheme("#1f5c73"), font: "comic-sans" }],
    ["styles hidden in a color", ownTheme("#1f5c73;background:url(https://example.com)")],
    ["styles hidden in an accent", ownTheme("#1f5c73", "red")],
  ])("refuses %s", (_, saved) => {
    expect(parseStoreTheme(saved)).toBeNull();
  });
});
