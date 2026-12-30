"use client";

import type { ReactNode } from "react";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { findFieldError, type FieldError } from "@/components/ui/field-errors";
import { SectionHeading } from "@/components/ui/section-heading";
import { TICKED, measurementFieldId, type ListingFormValues } from "../listing-form";
import { CATEGORIES, CONDITIONS, ERAS, measurementsFor } from "../listing-options";

type SectionProps = { values: ListingFormValues; errors: FieldError[] };

const PAIR_CLASSES = "grid grid-cols-2 gap-x-5 gap-y-4";

/** A numbered part of the listing form. */
export function FormSection({
  numeral,
  title,
  children,
}: {
  numeral: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading numeral={numeral}>{title}</SectionHeading>
      {children}
    </section>
  );
}

type ChoiceFieldProps = {
  id: string;
  label: string;
  value: string;
  options: [string, string][];
  error?: string;
  onChoose?: (value: string) => void;
};

/** A required select that starts on "Choose". */
function ChoiceField({ id, label, value, options, error, onChoose }: ChoiceFieldProps) {
  return (
    <SelectField
      // React clears a select after a form is sent. A new key makes it show the choice again.
      key={value}
      id={id}
      name={id}
      label={label}
      required
      defaultValue={value}
      onChange={(event) => onChoose?.(event.target.value)}
      error={error}
    >
      <option value="">Choose</option>
      {options.map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </SelectField>
  );
}

type PieceSectionProps = SectionProps & { onCategoryChange: (category: string) => void };

/** Section II: what the piece is. */
export function PieceSection({ values, errors, onCategoryChange }: PieceSectionProps) {
  return (
    <FormSection numeral="II" title="The piece">
      <TextField
        id="name"
        name="name"
        label="Name"
        required
        defaultValue={values.name}
        error={findFieldError(errors, "name")}
      />
      <TextAreaField
        id="description"
        name="description"
        label="Description"
        required
        defaultValue={values.description}
        error={findFieldError(errors, "description")}
      />
      <div className={PAIR_CLASSES}>
        <ChoiceField
          id="category"
          label="Category"
          value={values.category}
          options={Object.entries(CATEGORIES).map(([key, { label }]) => [key, label])}
          onChoose={onCategoryChange}
          error={findFieldError(errors, "category")}
        />
        <ChoiceField
          id="era"
          label="Era"
          value={values.era}
          options={Object.entries(ERAS)}
          error={findFieldError(errors, "era")}
        />
      </div>
      <TextField
        id="size"
        name="size"
        label="Size on tag, optional"
        hint="Such as M, 28 or 8 1/2. Old sizes run small, so measurements matter more."
        defaultValue={values.size}
        error={findFieldError(errors, "size")}
      />
      <div className={PAIR_CLASSES}>
        <div className="min-w-0">
          <TextField
            id="brand"
            name="brand"
            label="Brand"
            defaultValue={values.brand}
            error={findFieldError(errors, "brand")}
          />
          <CheckboxField
            name="brandUnknown"
            label="Brand unknown"
            defaultChecked={values.brandUnknown === TICKED}
          />
        </div>
        <div className="min-w-0">
          <TextField
            id="materials"
            name="materials"
            label="Materials"
            defaultValue={values.materials}
            error={findFieldError(errors, "materials")}
          />
          <CheckboxField
            name="materialsUnknown"
            label="Fabric unknown"
            defaultChecked={values.materialsUnknown === TICKED}
          />
        </div>
      </div>
    </FormSection>
  );
}

/** Section III: measurements that fit the chosen category. */
export function MeasurementsSection({
  values,
  errors,
  category,
}: SectionProps & { category: string }) {
  const fields = measurementsFor(category);
  return (
    <FormSection numeral="III" title="Measurements, inches">
      <p role="status" className="text-small text-muted">
        {fields.length > 0
          ? "Measure the piece laid flat. For waists and hips, measure straight across."
          : "Choose a category to see the measurements it needs."}
      </p>
      {fields.length > 0 && (
        <div className={PAIR_CLASSES}>
          {fields.map(({ name, label, optional }) => {
            const id = measurementFieldId(name);
            return (
              <TextField
                key={name}
                id={id}
                name={id}
                label={optional ? `${label}, optional` : label}
                inputMode="decimal"
                required={!optional}
                defaultValue={values.measurements[name]}
                error={findFieldError(errors, id)}
              />
            );
          })}
        </div>
      )}
    </FormSection>
  );
}

/** Section IV: how worn the piece is. */
export function ConditionSection({ values, errors }: SectionProps) {
  return (
    <FormSection numeral="IV" title="Condition">
      <ChoiceField
        id="condition"
        label="Overall"
        value={values.condition}
        options={Object.entries(CONDITIONS)}
        error={findFieldError(errors, "condition")}
      />
      <div>
        <TextField
          id="flaws"
          name="flaws"
          label="Flaws"
          defaultValue={values.flaws}
          error={findFieldError(errors, "flaws")}
        />
        <CheckboxField
          name="noFlaws"
          label="No flaws"
          defaultChecked={values.noFlaws === TICKED}
        />
      </div>
    </FormSection>
  );
}

/** Section V: what it costs and what it weighs packed. */
export function PriceSection({ values, errors }: SectionProps) {
  return (
    <FormSection numeral="V" title="Price and parcel">
      <div className={PAIR_CLASSES}>
        <TextField
          id="price"
          name="price"
          label="Price, USD"
          inputMode="decimal"
          required
          defaultValue={values.price}
          error={findFieldError(errors, "price")}
        />
        <TextField
          id="weight"
          name="weight"
          label="Weight, lb"
          hint="Packed and ready to ship."
          inputMode="decimal"
          required
          defaultValue={values.weight}
          error={findFieldError(errors, "weight")}
        />
      </div>
    </FormSection>
  );
}
