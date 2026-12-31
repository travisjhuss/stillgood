import type { ReactNode } from "react";
import { PhotoFrame, type FrameColor } from "./photo-frame";

type ItemSummaryProps = {
  name: string;
  photoUrl: string | null;
  color?: FrameColor;
  /** Short lines under the name, such as the store and the price. */
  children: ReactNode;
};

/** A small photo beside an item's name, for pages about buying one item. */
export function ItemSummary({ name, photoUrl, color = "violet", children }: ItemSummaryProps) {
  return (
    <section className="flex items-center gap-5">
      <div className="h-30 w-24 shrink-0">
        {/* Decorative here, because the name is right beside it. */}
        <PhotoFrame
          photo={photoUrl ? { url: photoUrl, description: "" } : undefined}
          color={color}
          sizes="6rem"
        />
      </div>
      <div className="min-w-0 pl-1.5 text-small text-muted">
        <h2 className="font-medium tracking-title wrap-anywhere text-ink uppercase">{name}</h2>
        {children}
      </div>
    </section>
  );
}
