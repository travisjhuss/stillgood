"use client";

import { useActionState } from "react";
import { setFeaturedAction, type FeatureState } from "../listing-actions";

type FeatureButtonProps = { listingId: string; itemName: string; isFeatured: boolean };

/** Adds a published item to the store's featured items, or takes it off. */
export function FeatureButton({ listingId, itemName, isFeatured }: FeatureButtonProps) {
  const [state, submit, isSaving] = useActionState<FeatureState>(
    () => setFeaturedAction(listingId, !isFeatured),
    {},
  );

  return (
    <form action={submit}>
      <button
        type="submit"
        // Not disabled, because a disabled button loses keyboard focus.
        aria-disabled={isSaving}
        onClick={(event) => {
          if (isSaving) event.preventDefault();
        }}
        className="min-h-11 min-w-11 cursor-pointer text-left underline underline-offset-2 hover:decoration-2"
      >
        {isFeatured ? "Stop featuring" : "Feature"}
        <span className="sr-only"> {itemName}</span>
      </button>
      {/* Always here, because screen readers announce changes only in regions they know. */}
      <p role="status" className="text-small text-magenta">
        {!isSaving && state.error && `! ${state.error}`}
      </p>
    </form>
  );
}
