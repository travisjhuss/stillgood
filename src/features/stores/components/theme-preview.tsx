import type { StoreTheme } from "../store-theme";
import { StoreThemeScope } from "./store-theme-scope";

// Drawings from the wireframes. They stand in for photos, so a new store has a preview too.
const SAMPLE_ITEMS = [
  {
    name: "Fringe jacket",
    price: "$85",
    drawing:
      "M38 22l12-8h20l12 8 18 12-6 52-10-2 2-34-4 70H38l-4-70 2 34-10 2-6-52zM50 14l10 14 10-14M60 28v92M34 92l-3 16m9-14l-2 16m42-18l3 16m-9-14l2 16",
  },
  {
    name: "High-rise denim",
    price: "$48",
    drawing:
      "M38 14h44l8 108H68l-8-70-8 70H30zM38 24h44M60 24v28M40 24c0 10 6 14 14 14M80 24c0 10-6 14-14 14",
  },
];

/** Black in every style, because the drawings sit on the same pale backdrop as photos. */
const DRAWING_LINE = "#111111";

type ThemePreviewProps = { store: { name: string; bio: string }; theme: StoreTheme };

/** A small sample of a store in a style, with two pretend items. */
export function ThemePreview({ store, theme }: ThemePreviewProps) {
  return (
    <section aria-label="Preview" className="border-2 border-ink">
      <StoreThemeScope theme={theme}>
        <div className="store-header-colors bg-paper px-4 py-5.5 text-center text-ink">
          <p className="store-name-font text-[calc(1.75rem*var(--store-name-scale))] leading-tight wrap-anywhere">
            {store.name}
          </p>
          {store.bio && <p className="line-clamp-2 pt-2 text-small wrap-anywhere">{store.bio}</p>}
        </div>
        <div aria-hidden="true" className="store-band" />
        <ul className="grid grid-cols-2 gap-5 px-4.5 py-5">
          {SAMPLE_ITEMS.map(({ name, price, drawing }) => (
            <li key={name} className="min-w-0">
              <div className="store-frame flex h-37.5 items-center justify-center bg-mist">
                <svg viewBox="0 0 120 140" aria-hidden="true" className="h-2/3">
                  <path
                    d={drawing}
                    fill="var(--store-accent)"
                    stroke={DRAWING_LINE}
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="pt-3 font-bold">{name}</p>
              <p>{price}</p>
            </li>
          ))}
        </ul>
      </StoreThemeScope>
    </section>
  );
}
