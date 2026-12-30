import Image from "next/image";
import Link from "next/link";
import { publicStorePath } from "@/features/stores/store-paths";
import type { FeaturableStore } from "../shop-queries";

/** The stepped frame's outline, drawn in a box of 390 by 372. */
const FRAME_PATH = "M26 360V96H56V66H96V36H146V12H244V36H294V66H334V96H364V360Z";

/**
 * The poster at the top of the shop: a black and teal panel with diagonal
 * stripes and one large photo in a stepped doorway. The whole panel is one link.
 */
export function StoreOfTheWeek({ store }: { store: FeaturableStore }) {
  return (
    <aside aria-label="Store of the week">
      <Link
        href={publicStorePath(store.slug)}
        // Pulled up behind the header, so the header's stepped line cuts into the black.
        className="relative -mt-3.5 grid overflow-hidden bg-ink text-paper no-underline -outline-offset-6 focus-visible:outline-paper md:grid-cols-[minmax(0,1.3fr)_minmax(0,25rem)_minmax(0,0.7fr)] md:px-14 md:pt-6"
      >
        <DiagonalStripes />
        <Doorway store={store} />
        <span className="relative flex flex-col items-start gap-3 bg-ink px-6 pt-3.5 pb-7 md:order-first md:bg-transparent md:px-0 md:pt-20">
          <span className="caps-label bg-pink px-2 py-0.5 text-ink">This week</span>
          <span className="text-title font-medium tracking-title wrap-anywhere uppercase md:text-title-lg">
            {store.name}
          </span>
          <VisitLabel className="md:hidden" />
        </span>
        <span className="relative hidden flex-col items-end gap-4 pt-16 text-right md:flex">
          <span className="line-clamp-4 wrap-anywhere">{store.bio}</span>
          <VisitLabel />
        </span>
      </Link>
    </aside>
  );
}

function VisitLabel({ className = "" }: { className?: string }) {
  return (
    <span className={`caps-label border-b border-paper pb-1 ${className}`}>Visit the store</span>
  );
}

function DiagonalStripes() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
    >
      <path d="M0 92L100 52V100H0Z" className="fill-teal" />
      <path d="M0 90L100 50V52L0 92Z" className="fill-pink" />
    </svg>
  );
}

function Doorway({ store }: { store: FeaturableStore }) {
  return (
    <span className="relative mx-auto block aspect-[390/372] w-full max-w-80 md:max-w-none">
      <svg aria-hidden="true" viewBox="0 0 390 372" className="absolute inset-0 size-full">
        <path d={FRAME_PATH} transform="translate(10 10)" className="fill-ink" />
        <path d={FRAME_PATH} className="fill-magenta" />
        <path
          d="M32 354V102H62V72H102V42H152V18H238V42H288V72H328V102H358V354Z"
          className="fill-paper"
        />
        <path
          d="M38.5 347.5V108.5H68.5V78.5H108.5V48.5H158.5V24.5H231.5V48.5H281.5V78.5H321.5V108.5H351.5V347.5Z"
          className="fill-ink"
        />
      </svg>
      <span className="doorway-photo absolute inset-0">
        <Image
          src={store.photoUrl}
          alt={store.photoDescription}
          fill
          sizes="(min-width: 48rem) 25rem, 20rem"
          loading="eager"
          fetchPriority="high"
          className="object-cover"
        />
      </span>
    </span>
  );
}
