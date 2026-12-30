import { z } from "zod";
import { createStoreSlug } from "./store-slug";
import { US_STATES } from "./us-states";

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 50;
const BIO_MAX_LENGTH = 300;
const ADDRESS_MAX_LENGTH = 100;
const TAGS_MAX_COUNT = 5;
const TAG_MAX_LENGTH = 20;
const ZIP_PATTERN = /^\d{5}(-\d{4})?$/;

const NAME_MESSAGE = `Use ${NAME_MIN_LENGTH} to ${NAME_MAX_LENGTH} characters for the store name.`;

const addressLine = (missingMessage: string) =>
  z
    .string()
    .trim()
    .min(1, missingMessage)
    .max(ADDRESS_MAX_LENGTH, `Use at most ${ADDRESS_MAX_LENGTH} characters.`);

/** Splits "Western, 70s, western" into ["western", "70s"]. */
function splitTags(tags: string): string[] {
  const names = tags.split(",").map((tag) => tag.trim().replace(/\s+/g, " ").toLowerCase());
  return [...new Set(names.filter(Boolean))];
}

/** Checks and tidies the store form. The keys match the names of the fields. */
export const storeDetailsSchema = z.object({
  name: z
    .string()
    .transform((name) => name.trim().replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(NAME_MIN_LENGTH, NAME_MESSAGE)
        .max(NAME_MAX_LENGTH, NAME_MESSAGE)
        .refine(
          (name) => createStoreSlug(name) !== "",
          "Use at least one letter from A to Z, or a number, in the store name.",
        ),
    ),
  bio: z.string().trim().max(BIO_MAX_LENGTH, `Use at most ${BIO_MAX_LENGTH} characters for the bio.`),
  tags: z
    .string()
    .transform(splitTags)
    .refine((tags) => tags.length <= TAGS_MAX_COUNT, `Use at most ${TAGS_MAX_COUNT} style tags.`)
    .refine(
      (tags) => tags.every((tag) => tag.length <= TAG_MAX_LENGTH),
      `Keep each style tag to ${TAG_MAX_LENGTH} characters.`,
    ),
  street: addressLine("Enter the street address you ship from."),
  unit: z
    .string()
    .trim()
    .max(ADDRESS_MAX_LENGTH, `Use at most ${ADDRESS_MAX_LENGTH} characters.`),
  city: addressLine("Enter a city."),
  state: z.string().refine((code) => Object.hasOwn(US_STATES, code), "Choose a state."),
  zip: z.string().trim().regex(ZIP_PATTERN, "Enter a 5 digit ZIP code."),
});

/** Store details that have passed every check. */
export type StoreDetails = z.output<typeof storeDetailsSchema>;
/** The text in each field, exactly as typed. */
export type StoreFormValues = z.input<typeof storeDetailsSchema>;

export const EMPTY_STORE_FORM: StoreFormValues = {
  name: "",
  bio: "",
  tags: "",
  street: "",
  unit: "",
  city: "",
  state: "",
  zip: "",
};

/** Reads the store fields from a sent form and ignores anything else in it. */
export function readStoreForm(form: FormData): StoreFormValues {
  const readField = (name: keyof StoreFormValues) => {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    name: readField("name"),
    bio: readField("bio"),
    tags: readField("tags"),
    street: readField("street"),
    unit: readField("unit"),
    city: readField("city"),
    state: readField("state"),
    zip: readField("zip"),
  };
}
