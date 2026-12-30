"use client";

import { useActionState, useState } from "react";
import { ErrorSummary } from "@/components/ui/error-summary";
import { FormLayout } from "@/components/ui/form-layout";
import { Message } from "@/components/ui/message";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextLink } from "@/components/ui/text-link";
import { saveListingAction } from "../listing-actions";
import type { ListingFormValues } from "../listing-form";
import { itemPath } from "../listing-paths";
import {
  ConditionSection,
  FormSection,
  MeasurementsSection,
  PieceSection,
  PriceSection,
} from "./listing-form-sections";
import { PhotoFields } from "./photo-fields";

type ListingFormProps = {
  listingId: string;
  isPublished: boolean;
  values: ListingFormValues;
  /** Saved photo addresses by position. */
  photoUrls: Record<number, string>;
};

/** Edits a draft or a published item. Photos save as they are added, and the rest on a button. */
export function ListingForm({ listingId, isPublished, values, photoUrls }: ListingFormProps) {
  const [state, formAction] = useActionState(saveListingAction.bind(null, listingId), { values });
  const [category, setCategory] = useState(values.category);
  const { errors = [] } = state;
  const section = { values: state.values, errors };

  return (
    <FormLayout action={formAction}>
      <ErrorSummary errors={errors} />
      {state.saved && (
        <Message
          variant="notice"
          title={isPublished ? "Your changes are saved." : "Your draft is saved."}
        >
          {isPublished && <TextLink href={itemPath(listingId)}>View the item</TextLink>}
        </Message>
      )}
      <FormSection numeral="I" title="Photos">
        <p className="text-small text-muted">
          Photos save as you add them. Describe each one for people who cannot see it, such as “Tan
          suede jacket, front, with long fringe”.
        </p>
        <PhotoFields
          listingId={listingId}
          savedUrls={photoUrls}
          descriptions={state.values.photoDescriptions}
          errors={errors}
        />
      </FormSection>
      <PieceSection {...section} onCategoryChange={setCategory} />
      <MeasurementsSection {...section} category={category} />
      <ConditionSection {...section} />
      <PriceSection {...section} />
      {isPublished ? (
        <SubmitButton intent="save" pendingLabel="Saving">
          Save changes
        </SubmitButton>
      ) : (
        <>
          <SubmitButton intent="preview" pendingLabel="Checking">
            Preview
          </SubmitButton>
          <SubmitButton intent="draft" pendingLabel="Saving" variant="outline">
            Save draft
          </SubmitButton>
        </>
      )}
    </FormLayout>
  );
}
