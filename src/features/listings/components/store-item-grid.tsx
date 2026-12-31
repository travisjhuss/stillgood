import Link from "next/link";
import { describeItem } from "../describe-item";
import { itemPath } from "../listing-paths";
import { formatPrice } from "../price";
import type { ItemCardData } from "../shop-queries";
import { StorePhoto } from "./store-photo";

/** A store's items in its own style: two in a row on phones, up to four on desktops. */
export function StoreItemGrid({ items }: { items: ItemCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-7.5 md:grid-cols-3 md:gap-x-7 md:gap-y-10 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <Link href={itemPath(item.id)} className="flex flex-col no-underline hover:underline">
            <div className="mb-3.5 h-50 md:h-75">
              <StorePhoto
                photo={{ url: item.photoUrl, description: item.photoDescription }}
                sizes="(min-width: 64rem) 25vw, (min-width: 48rem) 33vw, 50vw"
              />
            </div>
            <h3 className="font-bold wrap-anywhere">{item.name}</h3>
            <p className="text-small">{describeItem(item)}</p>
            {item.priceCents !== null && <p>{formatPrice(item.priceCents)}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
