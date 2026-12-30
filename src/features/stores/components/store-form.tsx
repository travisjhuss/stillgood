"use client";

import { useActionState, useState } from "react";
import { ErrorSummary } from "@/components/ui/error-summary";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { findFieldError } from "@/components/ui/field-errors";
import { FormLayout } from "@/components/ui/form-layout";
import { Message } from "@/components/ui/message";
import { SubmitButton } from "@/components/ui/submit-button";
import { createStoreAction, updateStoreAction } from "../store-actions";
import { publicStorePath } from "../store-paths";
import { EMPTY_STORE_FORM, type StoreFormValues } from "../store-rules";
import { createStoreSlug } from "../store-slug";
import { US_STATES } from "../us-states";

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
      <TextField
        id="street"
        name="street"
        label="Ship-from street address"
        autoComplete="address-line1"
        required
        defaultValue={values.street}
        error={findFieldError(errors, "street")}
      />
      <TextField
        id="unit"
        name="unit"
        label="Apartment or unit, optional"
        autoComplete="address-line2"
        defaultValue={values.unit}
        error={findFieldError(errors, "unit")}
      />
      <TextField
        id="city"
        name="city"
        label="City"
        autoComplete="address-level2"
        required
        defaultValue={values.city}
        error={findFieldError(errors, "city")}
      />
      <div className="grid grid-cols-2 gap-x-5 gap-y-4">
        <SelectField
          // React clears a select after a form is sent. A new key makes it show the choice again.
          key={values.state}
          id="state"
          name="state"
          label="State"
          autoComplete="address-level1"
          required
          defaultValue={values.state}
          error={findFieldError(errors, "state")}
        >
          <option value="">Choose</option>
          {Object.entries(US_STATES).map(([code, stateName]) => (
            <option key={code} value={code}>
              {stateName}
            </option>
          ))}
        </SelectField>
        <TextField
          id="zip"
          name="zip"
          label="ZIP code"
          inputMode="numeric"
          autoComplete="postal-code"
          required
          defaultValue={values.zip}
          error={findFieldError(errors, "zip")}
        />
      </div>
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
