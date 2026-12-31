/** A color as "#" and six digits, the form a browser's color picker gives. */
export const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

/** The least contrast WCAG AA allows for normal text. */
export const MIN_TEXT_CONTRAST = 4.5;

const BLACK = "#000000";
const WHITE = "#ffffff";

const readChannels = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));

/** Returns how bright a color looks, from 0 to 1, by WCAG's formula. */
function measureLuminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = readChannels(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Returns the WCAG contrast between two colors, from 1 (the same) to 21 (black on white). */
export function measureContrast(first: string, second: string): number {
  const [darker = 0, lighter = 0] = [measureLuminance(first), measureLuminance(second)].sort(
    (a, b) => a - b,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

/** Picks black or white text, whichever is easier to read. One of them always passes WCAG AA. */
export function pickTextColor(background: string): typeof BLACK | typeof WHITE {
  return measureContrast(WHITE, background) >= measureContrast(BLACK, background) ? WHITE : BLACK;
}

/** Mixes a color into white. An amount of 0 gives white, and 1 gives the color itself. */
export function tintWhite(hex: string, amount: number): string {
  const channels = readChannels(hex).map((channel) =>
    Math.round(255 - (255 - channel) * amount)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${channels.join("")}`;
}
