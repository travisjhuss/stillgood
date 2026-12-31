import { z } from "zod";
import { listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { MAX_PACKAGE_POUNDS, findShippingCents } from "@/features/shipping/shipping-price";
import {
  FIELD_ORDER,
  TICKED,
  measurementFieldId,
  photoDescriptionFieldId,
  photoFieldId,
  type ListingFormValues,
} from "./listing-form";
import {
  CATEGORIES,
  CONDITIONS,
  ERAS,
  isChoice,
  measurementsFor,
  type CategoryKey,
  type ConditionKey,
  type EraKey,
} from "./listing-options";
import { poundsToOunces } from "./package-weight";
import { PHOTO_SLOTS } from "./photo-slots";
import { formatPrice, parsePriceCents } from "./price";

const NAME_MAX_LENGTH = 80;
const DESCRIPTION_MAX_LENGTH = 2000;
const SHORT_TEXT_MAX_LENGTH = 100;
const SIZE_MAX_LENGTH = 20;
const FLAWS_MAX_LENGTH = 500;
const PHOTO_DESCRIPTION_MAX_LENGTH = 200;
const MIN_PRICE_CENTS = 100;
const MAX_PRICE_CENTS = 1_000_000;
const MAX_INCHES = 100;
const NUMBER_PATTERN = /^\d{1,4}(\.\d{1,2})?$/;

export type Measurement = { name: string; inches: number };
export type PhotoDescription = { position: number; description: string };

/** A listing's details, tidied and ready to save. Null means not filled in yet. */
export type ListingDetails = {
  name: string;
  description: string;
  category: CategoryKey | null;
  era: EraKey | null;
  size: string | null;
  brand: string | null;
  brandUnknown: boolean;
  materials: string | null;
  materialsUnknown: boolean;
  condition: ConditionKey | null;
  flaws: string | null;
  noFlaws: boolean;
  priceCents: number | null;
  packageWeightOz: number | null;
  measurements: Measurement[];
  photoDescriptions: PhotoDescription[];
};

const text = (maxLength: number) =>
  z.string().trim().max(maxLength, `Use at most ${maxLength} characters.`);

const optionalText = (maxLength: number) => text(maxLength).transform((value) => value || null);

const checkbox = z.string().transform((value) => value === TICKED);

/** An unknown choice counts as empty, because only a changed form can send one. */
const choice = <Choices extends object>(choices: Choices) =>
  z.string().transform((key) => (isChoice(choices, key) ? key : null));

const price = z.string().transform((value, ctx) => {
  if (!value.trim()) return null;
  const cents = parsePriceCents(value);
  if (cents === null) {
    ctx.addIssue({ code: "custom", message: "Enter the price as a number, such as 85 or 85.50." });
    return z.NEVER;
  }
  if (cents < MIN_PRICE_CENTS) {
    ctx.addIssue({
      code: "custom",
      message: `Enter a price of at least ${formatPrice(MIN_PRICE_CENTS)}.`,
    });
  }
  if (cents > MAX_PRICE_CENTS) {
    ctx.addIssue({
      code: "custom",
      message: `Enter a price of at most ${formatPrice(MAX_PRICE_CENTS)}.`,
    });
  }
  return cents;
});

/** A number above zero, or null when left empty. */
const optionalNumber = (max: number, message: string) =>
  z.string().transform((value, ctx) => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const amount = NUMBER_PATTERN.test(trimmed) ? Number(trimmed) : 0;
    if (amount > 0 && amount <= max) return amount;
    ctx.addIssue({ code: "custom", message });
    return z.NEVER;
  });

const WEIGHT_MESSAGE = `Enter the weight in pounds, up to ${MAX_PACKAGE_POUNDS}, such as 3 or 2.5.`;
const weight = optionalNumber(MAX_PACKAGE_POUNDS, WEIGHT_MESSAGE).transform((pounds) =>
  pounds === null ? null : poundsToOunces(pounds),
);

const inches = (label: string) =>
  optionalNumber(MAX_INCHES, `${label}: enter inches up to ${MAX_INCHES}, such as 20 or 20.5.`);

const detailsSchema = z
  .object({
    name: text(NAME_MAX_LENGTH).transform((name) => name.replace(/\s+/g, " ")),
    description: text(DESCRIPTION_MAX_LENGTH),
    category: choice(CATEGORIES),
    era: choice(ERAS),
    size: optionalText(SIZE_MAX_LENGTH),
    brand: optionalText(SHORT_TEXT_MAX_LENGTH),
    brandUnknown: checkbox,
    materials: optionalText(SHORT_TEXT_MAX_LENGTH),
    materialsUnknown: checkbox,
    condition: choice(CONDITIONS),
    flaws: optionalText(FLAWS_MAX_LENGTH),
    noFlaws: checkbox,
    price,
    weight,
  })
  .superRefine((details, ctx) => {
    const refuseBoth = (field: string, isBoth: boolean, message: string) => {
      if (isBoth) ctx.addIssue({ code: "custom", path: [field], message });
    };
    refuseBoth(
      "brand",
      Boolean(details.brand && details.brandUnknown),
      "Clear the brand, or untick Brand unknown.",
    );
    refuseBoth(
      "materials",
      Boolean(details.materials && details.materialsUnknown),
      "Clear the materials, or untick Fabric unknown.",
    );
    refuseBoth(
      "flaws",
      Boolean(details.flaws && details.noFlaws),
      "Clear the flaws, or untick No flaws.",
    );
  });

/**
 * Checks what was typed, but lets fields stay empty so a draft can be saved
 * early. Returns the tidied details, or null when something typed is wrong.
 */
export function checkListingForm(values: ListingFormValues): {
  details: ListingDetails | null;
  errors: FieldError[];
} {
  const main = detailsSchema.safeParse(values);
  const errors = main.success ? [] : listFieldErrors(main.error);

  // Only the chosen category's measurements count, so ones typed before a change are dropped.
  const measurements: Measurement[] = [];
  for (const { name, label } of measurementsFor(values.category)) {
    const amount = inches(label).safeParse(values.measurements[name] ?? "");
    if (!amount.success) errors.push(toError(measurementFieldId(name), amount.error));
    else if (amount.data !== null) measurements.push({ name, inches: amount.data });
  }

  const photoDescriptions: PhotoDescription[] = [];
  for (const { position } of PHOTO_SLOTS) {
    const description = text(PHOTO_DESCRIPTION_MAX_LENGTH).safeParse(
      values.photoDescriptions[position] ?? "",
    );
    if (!description.success) {
      errors.push(toError(photoDescriptionFieldId(position), description.error));
    } else photoDescriptions.push({ position, description: description.data });
  }

  if (!main.success || errors.length > 0) return { details: null, errors: sortErrors(errors) };
  const { price: priceCents, weight: packageWeightOz, ...rest } = main.data;
  return {
    details: { ...rest, priceCents, packageWeightOz, measurements, photoDescriptions },
    errors: [],
  };
}

/**
 * Lists what a listing still needs before buyers may see it. Used on the form
 * and again on the saved listing when it is published.
 */
export function findMissingDetails(
  details: ListingDetails,
  /** The places that have a photo. */
  photoPositions: readonly number[],
): FieldError[] {
  const errors: FieldError[] = [];
  const require = (isFilled: unknown, fieldId: string, message: string) => {
    if (!isFilled) errors.push({ fieldId, message });
  };

  for (const { position, label, required } of PHOTO_SLOTS) {
    const hasPhoto = photoPositions.includes(position);
    if (required) {
      require(hasPhoto, photoFieldId(position), `Add a ${label.toLowerCase()} photo.`);
    }
    const description = details.photoDescriptions.find((photo) => photo.position === position);
    require(
      !hasPhoto || description?.description,
      photoDescriptionFieldId(position),
      `Describe the photo: ${label}.`,
    );
  }

  require(details.name, "name", "Enter a name.");
  require(details.description, "description", "Enter a description.");
  require(details.category, "category", "Choose a category.");
  require(details.era, "era", "Choose an era, or Unsure.");
  require(
    details.brand || details.brandUnknown,
    "brand",
    "Enter the brand, or tick Brand unknown.",
  );
  require(
    details.materials || details.materialsUnknown,
    "materials",
    "Enter the materials, or tick Fabric unknown.",
  );
  for (const { name, label, optional } of measurementsFor(details.category)) {
    require(
      optional || details.measurements.some((measurement) => measurement.name === name),
      measurementFieldId(name),
      `Enter the measurement: ${label}.`,
    );
  }
  require(details.condition, "condition", "Choose the condition.");
  require(details.flaws || details.noFlaws, "flaws", "Describe the flaws, or tick No flaws.");
  require(details.priceCents, "price", "Enter a price.");
  require(details.packageWeightOz, "weight", "Enter the package weight.");
  // A draft saved before the limit was lowered can still be over it.
  require(
    details.packageWeightOz === null || findShippingCents(details.packageWeightOz) !== null,
    "weight",
    WEIGHT_MESSAGE,
  );
  return errors;
}

function toError(fieldId: string, error: z.ZodError): FieldError {
  return { fieldId, message: error.issues[0]?.message ?? "Check this field." };
}

function sortErrors(errors: FieldError[]): FieldError[] {
  return errors.toSorted(
    (first, second) => FIELD_ORDER.indexOf(first.fieldId) - FIELD_ORDER.indexOf(second.fieldId),
  );
}

/**
 * Lists every problem that stops a listing from being shown to buyers: what is
 * typed wrong and what is missing, so nobody has to fix one kind to see the other.
 */
export function findAllProblems(
  values: ListingFormValues,
  photoPositions: readonly number[],
): FieldError[] {
  const { details, errors } = checkListingForm(values);
  if (details) return findMissingDetails(details, photoPositions);

  // Empty the wrong fields, so the rest can still be checked for gaps.
  const wrong = new Set(errors.map(({ fieldId }) => fieldId));
  const clear = <Key extends string | number>(
    fields: Record<Key, string>,
    toFieldId: (key: string) => string,
  ) =>
    Object.fromEntries(
      Object.entries<string>(fields).map(([key, value]) => [
        key,
        wrong.has(toFieldId(key)) ? "" : value,
      ]),
    );
  const { measurements, photoDescriptions, ...fields } = values;
  const remaining = checkListingForm({
    ...values,
    ...clear(fields, (name) => name),
    measurements: clear(measurements, measurementFieldId),
    photoDescriptions: clear(photoDescriptions, (key) => photoDescriptionFieldId(Number(key))),
  });
  if (!remaining.details) return errors;

  const missing = findMissingDetails(remaining.details, photoPositions);
  return sortErrors([...errors, ...missing.filter(({ fieldId }) => !wrong.has(fieldId))]);
}
