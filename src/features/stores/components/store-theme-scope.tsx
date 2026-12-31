import type { CSSProperties, ReactNode } from "react";
import { STORE_FONT_FAMILIES, getNameScale } from "@/styles/store-fonts";
import { resolveStoreLook, type StoreTheme } from "../store-theme";

type StoreThemeScopeProps = {
  /** Null shows the plain style of a store that has not picked one. */
  theme: StoreTheme | null;
  className?: string;
  children: ReactNode;
};

/**
 * Gives everything inside it a store's colors, fonts, band and frames, by setting
 * the values store-themes.css reads. The store page and the preview both use it, so
 * the preview always matches.
 */
export function StoreThemeScope({ theme, className = "", children }: StoreThemeScopeProps) {
  const { shape, colors, nameFont, bodyFont } = resolveStoreLook(theme);
  const values = {
    "--store-header": colors.header,
    "--store-header-text": colors.headerText,
    "--store-page": colors.page,
    "--store-text": colors.text,
    "--store-accent": colors.accent,
    "--store-name-font": STORE_FONT_FAMILIES[nameFont],
    "--store-name-scale": getNameScale(nameFont),
    "--store-body-font": STORE_FONT_FAMILIES[bodyFont],
  } as CSSProperties; // React's type does not know custom properties.

  return (
    <div
      data-store-shape={shape}
      style={values}
      className={`store-theme bg-paper font-sans text-ink ${className}`}
    >
      {children}
    </div>
  );
}
