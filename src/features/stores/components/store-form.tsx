"use client";

import { useActionState, useState } from "react";
import { ErrorSummary } from "@/components/ui/error-summary";
import { TextAreaField, TextField } from "@/components/ui/field";
import { findFieldError } from "@/components/ui/field-errors";
import { FormLayout } from "@/components/ui/form-layout";
import { Message } from "@/components/ui/message";
import { SubmitButton } from "@/components/ui/submit-button";
import { UsAddressFields } from "@/features/shipping/components/us-address-fields";
import { createStoreAction, updateStoreAction } from "../store-actions";
import { publicStorePath } from "../store-paths";
import { EMPTY_STORE_FORM, type StoreFormValues } from "../store-rules";
import { createStoreSlug } from "../store-slug";

type StoreFormProps = {
  /** The store to change. Leave it out to create a new one. */
  store?: { slug: string; values: StoreFormValues };
};

/** Creates a store, or edits the seller's own one. */
export function StoreForm({ store }: StoreFormProps) {
  const [state, formAction] = useActionState(store ? updateStoreAction : createStoreAction, {
    values: store?.values ?? EMPTY_STORE_FORM,
  });
  const [name, setName] = useState(state.values.name);
  const { values, errors = [] } = state;
  const slug = store?.slug ?? createStoreSlug(name);

  return (
    <FormLayout action={formAction}>
      <ErrorSummary errors={errors} />
      {state.saved && <Message variant="notice" title="Your changes are saved." />}
      <TextField
        id="name"
        name="name"
        label="Store name"
        autoComplete="organization"
        required
        defaultValue={values.name}
        onChange={(event) => setName(event.target.value)}
        hint={`Web address: ${publicStorePath(slug || "your-store-name")}. It cannot change later.`}
        error={findFieldError(errors, "name")}
      />
      <TextAreaField
        id="bio"
        name="bio"
        label="Bio, optional"
        defaultValue={values.bio}
        error={findFieldError(errors, "bio")}
      />
      <TextField
        id="tags"
        name="tags"
        label="Style tags, optional"
        defaultValue={values.tags}
        hint="Up to 5, separated by commas, such as western, 70s, leather."
        error={findFieldError(errors, "tags")}
      />
      <UsAddressFields
        streetLabel="Ship-from street address"
        unitLabel="Apartment or unit, optional"
        values={values}
        errors={errors}
      />
      <p className="text-small text-muted">
        Your address is used for labels and is never shown on your store.
      </p>
      {store ? (
        <SubmitButton pendingLabel="Saving">Save changes</SubmitButton>
      ) : (
        <SubmitButton pendingLabel="Creating store">Create store</SubmitButton>
      )}
    </FormLayout>
  );
}
