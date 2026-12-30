import {
  CATEGORIES,
  ERAS,
  isChoice,
  measurementsFor,
  type CategoryKey,
  type EraKey,
} from "./listing-options";
import { parsePriceCents } from "./price";

const SEARCH_MAX_LENGTH = 100;
const INCHES_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;
const PAGE_PATTERN = /^[1-9]\d{0,3}$/;

export const SORTS = {
  newest: "Newest first",
  "price-low": "Price, low to high",
  "price-high": "Price, high to low",
} as const;

export type SortKey = keyof typeof SORTS;

/** The parts of the shop's address, such as "/?q=suede&category=outerwear". */
export const SHOP_PARAMS = {
  search: "q",
  category: "category",
  era: "era",
  minPrice: "min-price",
  maxPrice: "max-price",
  sort: "sort",
  page: "page",
} as const;

/** The address parts for a measurement's smallest and largest size. */
export const measurementParams = (name: string) => ({
  min: `${name}-min`,
  max: `${name}-max`,
});

export type InchesRange = { name: string; min?: number; max?: number };

/** What a visitor asked the shop to show. */
export type ShopFilters = {
  search: string;
  category: CategoryKey | null;
  era: EraKey | null;
  minPriceCents: number | null;
  maxPriceCents: number | null;
  measurements: InchesRange[];
  sort: SortKey;
  page: number;
};

/** The parts of the address that mean something, as text. Anything else is dropped. */
export type ShopParams = Record<string, string>;
type AddressParams = Record<string, string | string[] | undefined>;

/** Reads the shop's address. People can type anything there, so parts that make no sense are ignored. */
export function readShopParams(address: AddressParams): ShopParams {
  const params: ShopParams = {};
  const keep = (name: string, isValid: (value: string) => boolean) => {
    const value = address[name];
    const text = typeof value === "string" ? value.trim() : "";
    if (text && isValid(text)) params[name] = text;
  };

  keep(SHOP_PARAMS.search, (text) => text.length <= SEARCH_MAX_LENGTH && !text.includes("\0"));
  keep(SHOP_PARAMS.category, (text) => isChoice(CATEGORIES, text));
  keep(SHOP_PARAMS.era, (text) => isChoice(ERAS, text));
  keep(SHOP_PARAMS.minPrice, (text) => parsePriceCents(text) !== null);
  keep(SHOP_PARAMS.maxPrice, (text) => parsePriceCents(text) !== null);
  keep(SHOP_PARAMS.sort, (text) => isChoice(SORTS, text));
  keep(SHOP_PARAMS.page, (text) => PAGE_PATTERN.test(text));
  for (const { name } of measurementsFor(params[SHOP_PARAMS.category])) {
    const { min, max } = measurementParams(name);
    keep(min, (text) => INCHES_PATTERN.test(text));
    keep(max, (text) => INCHES_PATTERN.test(text));
  }
  return params;
}

/** Turns the address parts into values the database query can use. */
export function toShopFilters(params: ShopParams): ShopFilters {
  const category = params[SHOP_PARAMS.category];
  const era = params[SHOP_PARAMS.era];
  const sort = params[SHOP_PARAMS.sort];
  const readInches = (name: string) => (params[name] ? Number(params[name]) : undefined);

  return {
    search: params[SHOP_PARAMS.search] ?? "",
    category: isChoice(CATEGORIES, category) ? category : null,
    era: isChoice(ERAS, era) ? era : null,
    minPriceCents: parsePriceCents(params[SHOP_PARAMS.minPrice] ?? ""),
    maxPriceCents: parsePriceCents(params[SHOP_PARAMS.maxPrice] ?? ""),
    measurements: measurementsFor(category)
      .map(({ name }) => {
        const { min, max } = measurementParams(name);
        return { name, min: readInches(min), max: readInches(max) };
      })
      .filter(({ min, max }) => min !== undefined || max !== undefined),
    sort: isChoice(SORTS, sort) ? sort : "newest",
    page: Number(params[SHOP_PARAMS.page] ?? 1),
  };
}

/** Returns the shop's address with these parts. */
export function shopPath(params: ShopParams): string {
  const query = new URLSearchParams(params).toString();
  return query ? `/?${query}` : "/";
}

/**
 * Returns the parts to keep when the category changes. Measurements belong to
 * one category, and the page number to one set of results.
 */
export function withCategory(params: ShopParams, category: CategoryKey | null): ShopParams {
  const kept = [
    SHOP_PARAMS.search,
    SHOP_PARAMS.era,
    SHOP_PARAMS.minPrice,
    SHOP_PARAMS.maxPrice,
    SHOP_PARAMS.sort,
  ];
  return {
    ...Object.fromEntries(kept.flatMap((name) => (params[name] ? [[name, params[name]]] : []))),
    ...(category && { [SHOP_PARAMS.category]: category }),
  };
}

/** Counts the choices made in the filter panel. The search and category are shown outside it. */
export function countPanelFilters(params: ShopParams): number {
  const outside: string[] = [
    SHOP_PARAMS.search,
    SHOP_PARAMS.category,
    SHOP_PARAMS.sort,
    SHOP_PARAMS.page,
  ];
  return Object.keys(params).filter((name) => !outside.includes(name)).length;
}
