import Link from "next/link";
import { CATEGORIES, isChoice } from "../listing-options";
import { SHOP_PARAMS, shopPath, withCategory, type ShopParams } from "../shop-filters";

/** Links that narrow the shop to one category. The row scrolls sideways on small screens. */
export function CategoryTabs({ params }: { params: ShopParams }) {
  const current = params[SHOP_PARAMS.category] ?? null;
  const tabs = [
    { key: null, label: "All" },
    ...Object.entries(CATEGORIES).map(([key, { label }]) => ({ key, label })),
  ];

  return (
    <nav aria-label="Categories">
      {/* The padding leaves room for focus rings, which scrolling would cut off. */}
      <ul className="-mx-1.5 flex gap-6 overflow-x-auto px-1.5 py-1.5 lg:gap-7">
        {tabs.map(({ key, label }) => {
          const isCurrent = key === current;
          return (
            <li key={label}>
              <Link
                href={shopPath(withCategory(params, isChoice(CATEGORIES, key) ? key : null))}
                aria-current={isCurrent ? "page" : undefined}
                className={`caps-label flex min-h-11 min-w-11 items-center justify-center border-b-3 no-underline hover:underline ${
                  isCurrent ? "border-magenta" : "border-transparent"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
