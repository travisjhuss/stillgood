import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { ERAS, measurementsFor } from "../listing-options";
import {
  SHOP_PARAMS,
  SORTS,
  countPanelFilters,
  measurementParams,
  shopPath,
  type ShopParams,
} from "../shop-filters";
import { KeptParams } from "./kept-params";

/** Keeps what the panel does not set: the search and the category. */
function keepOutsidePanel(params: ShopParams): ShopParams {
  const outside: string[] = [SHOP_PARAMS.search, SHOP_PARAMS.category];
  return Object.fromEntries(Object.entries(params).filter(([name]) => outside.includes(name)));
}

/**
 * The filters and the sort order, folded away until needed. A plain form and the
 * browser's own details element, so it works before any JavaScript loads.
 */
export function FilterPanel({ params }: { params: ShopParams }) {
  const filterCount = countPanelFilters(params);
  const measurements = measurementsFor(params[SHOP_PARAMS.category]);
  const kept = keepOutsidePanel(params);

  return (
    // A new key folds the panel away again and refills it after each change.
    <details key={shopPath(params)}>
      <summary className="caps-label ml-auto flex min-h-11 w-fit cursor-pointer items-center hover:underline">
        Filter and sort{filterCount > 0 && ` (${filterCount})`}
      </summary>
      <form action="/" className="mt-3 flex flex-col gap-6 border-2 border-ink p-5">
        <KeptParams params={kept} except={[]} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <SelectField
            id="sort"
            name={SHOP_PARAMS.sort}
            label="Sort by"
            defaultValue={params[SHOP_PARAMS.sort]}
          >
            {Object.entries(SORTS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="era"
            name={SHOP_PARAMS.era}
            label="Era"
            defaultValue={params[SHOP_PARAMS.era]}
          >
            <option value="">Any</option>
            {Object.entries(ERAS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </SelectField>
          <RangeFields
            label="Price, USD"
            min={SHOP_PARAMS.minPrice}
            max={SHOP_PARAMS.maxPrice}
            params={params}
          />
          {measurements.map(({ name, label }) => (
            <RangeFields
              key={name}
              label={`${label}, inches`}
              {...measurementParams(name)}
              params={params}
            />
          ))}
        </div>
        {measurements.length === 0 && (
          <p className="text-small text-muted">Pick a category first to filter by measurements.</p>
        )}
        <div className="flex max-w-xl flex-col gap-4">
          <Button type="submit">Show items</Button>
          {filterCount > 0 && (
            <Link href={shopPath(kept)} className="inline-flex min-h-11 items-center self-start">
              Clear filters
            </Link>
          )}
        </div>
      </form>
    </details>
  );
}

type RangeFieldsProps = { label: string; min: string; max: string; params: ShopParams };

/** A smallest and largest value that belong together. */
function RangeFields({ label, min, max, params }: RangeFieldsProps) {
  // The number type makes the browser refuse anything else before the form is sent.
  const numberProps = { type: "number", inputMode: "decimal", min: 0, step: "any" } as const;
  return (
    <fieldset className="min-w-0">
      <legend className="text-small">{label}</legend>
      <div className="grid grid-cols-2 gap-5">
        <TextField id={min} name={min} label="From" defaultValue={params[min]} {...numberProps} />
        <TextField id={max} name={max} label="To" defaultValue={params[max]} {...numberProps} />
      </div>
    </fieldset>
  );
}
