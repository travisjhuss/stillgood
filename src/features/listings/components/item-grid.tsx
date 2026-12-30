import Link from "next/link";
import { itemPath } from "../listing-paths";
import { ERAS, describeEra, isChoice } from "../listing-options";
import { formatPrice } from "../price";
import type { ItemCardData } from "../shop-queries";
import { PhotoFrame, rotateFrameColor } from "./photo-frame";

type ItemGridProps = {
  items: ItemCardData[];
  /** Heading level for the item names, so they fit the page outline. */
  headingLevel?: 2 | 3;
};

/** Items for sale: two in a row on phones, up to four on desktops. */
export function ItemGrid({ items, headingLevel = 2 }: ItemGridProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <ul className="grid grid-cols-2 gap-x-4.5 gap-y-7.5 pr-1.5 md:grid-cols-3 md:gap-x-7 md:gap-y-10 lg:grid-cols-4">
      {items.map((item, index) => (
        <li key={item.id} className="min-w-0">
          <Link
            href={itemPath(item.id)}
            className="flex flex-col gap-0.5 no-underline hover:underline"
          >
            <div className="mb-3.5 h-56 md:h-75">
              <PhotoFrame
                photo={{ url: item.photoUrl, description: item.photoDescription }}
                color={rotateFrameColor(index)}
                sizes="(min-width: 64rem) 25vw, (min-width: 48rem) 33vw, 50vw"
              />
            </div>
            <Heading className="text-small font-medium tracking-title wrap-anywhere uppercase">
              {item.name}
            </Heading>
            <p className="text-small text-muted">{describeItem(item)}</p>
            {item.priceCents !== null && (
              <p className="font-medium">{formatPrice(item.priceCents)}</p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Joins the era and size, such as "1970s · M". */
function describeItem({ era, size }: ItemCardData): string {
  return [isChoice(ERAS, era) && describeEra(era), size].filter(Boolean).join(" · ");
}
