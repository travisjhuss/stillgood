"use client";

import Link from "next/link";
import { useState } from "react";
import { describeItem } from "../describe-item";
import { itemPath } from "../listing-paths";
import { formatPrice } from "../price";
import type { ItemCardData } from "../shop-queries";
import { StorePhoto } from "./store-photo";
import { useSwipe } from "./use-swipe";

/**
 * A store's featured items, one at a time, with arrows or a swipe. It never moves by
 * itself, and items swap without sliding, so there is no motion to reduce. With one
 * item there are no arrows or count, and with none it shows nothing.
 *
 * Phones stack everything. Desktops put the name on the left, the photo slightly
 * right of center between the arrows, and the price on the right.
 */
export function FeaturedItems({ items }: { items: ItemCardData[] }) {
  const [shown, setShown] = useState(0);
  const hasSeveral = items.length > 1;
  const move = (direction: 1 | -1) =>
    setShown((current) => (current + direction + items.length) % items.length);
  const swipe = useSwipe((direction) => {
    if (hasSeveral) move(direction);
  });

  const item = items[shown] ?? items[0];
  if (!item) return null;
  const price = item.priceCents === null ? null : formatPrice(item.priceCents);

  return (
    <section
      aria-labelledby="featured-heading"
      className="store-header-colors featured-items bg-paper px-6 pb-7 text-center text-ink md:px-14 md:pb-9"
    >
      <h2 id="featured-heading" className="caps-label [grid-area:title] lg:self-end lg:text-left">
        Featured
      </h2>
      <div
        {...swipe}
        className="h-82 w-full max-w-102 touch-pan-y justify-self-center px-3 select-none [grid-area:photo] md:h-110 lg:px-0"
      >
        <Link
          href={itemPath(item.id)}
          draggable={false}
          aria-label={[item.name, price].filter(Boolean).join(", ")}
          className="block size-full"
        >
          <StorePhoto
            // A new element for each item, so the last photo never shows with the next name.
            key={item.id}
            photo={{ url: item.photoUrl, description: item.photoDescription }}
            sizes="(min-width: 30rem) 26rem, 90vw"
            isMain
          />
        </Link>
      </div>
      <h3 className="store-name-font text-[1.625rem] leading-[1.15] wrap-anywhere [grid-area:name] lg:self-start lg:text-left lg:text-[calc(2.25rem*var(--store-name-scale))] xl:text-[calc(3rem*var(--store-name-scale))]">
        {item.name}
      </h3>
      {price && (
        <p className="[grid-area:price] lg:self-end lg:text-right lg:text-[1.75rem]">{price}</p>
      )}
      {hasSeveral && (
        <>
          <ArrowButton direction="previous" onClick={() => move(-1)} />
          <p role="status" className="self-center text-small tracking-[0.1em] [grid-area:count]">
            {items.indexOf(item) + 1} of {items.length}
            <span className="sr-only">: {item.name}</span>
          </p>
          <ArrowButton direction="next" onClick={() => move(1)} />
        </>
      )}
      <div className="hidden flex-col items-end self-start text-right [grid-area:more] lg:flex">
        <p>{describeItem(item)}</p>
        <Link href={itemPath(item.id)} className="flex min-h-11 items-center">
          View item<span className="sr-only">: {item.name}</span>
        </Link>
      </div>
    </section>
  );
}

type ArrowButtonProps = { direction: "previous" | "next"; onClick: () => void };

function ArrowButton({ direction, onClick }: ArrowButtonProps) {
  const isNext = direction === "next";

  return (
    <button
      type="button"
      aria-label={isNext ? "Next featured item" : "Previous featured item"}
      onClick={onClick}
      className={`store-button flex size-12 cursor-pointer items-center justify-center self-center ${
        isNext ? "[grid-area:next]" : "justify-self-end [grid-area:previous]"
      }`}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <path
          d={isNext ? "M7 3l7 7-7 7" : "M13 3L6 10l7 7"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    </button>
  );
}
