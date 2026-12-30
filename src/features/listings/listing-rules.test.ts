import { describe, expect, it } from "vitest";
import { TICKED, readListingForm, toFormValues, type ListingFormValues } from "./listing-form";
import { checkListingForm, findAllProblems } from "./listing-rules";
import { VALID_LISTING_FORM } from "./testing/test-listings";

const EMPTY_FORM = readListingForm(new FormData());
const FRONT_AND_BACK = [1, 2];

const withChanges = (changes: Partial<ListingFormValues>) => ({ ...VALID_LISTING_FORM, ...changes });
const messagesFor = (changes: Partial<ListingFormValues>) =>
  findAllProblems(withChanges(changes), FRONT_AND_BACK).map(({ message }) => message);

describe("a draft", () => {
  it("may be empty", () => {
    expect(checkListingForm(EMPTY_FORM)).toMatchObject({
      errors: [],
      details: { name: "", priceCents: null, category: null, measurements: [] },
    });
  });

  it("still has to make sense where it is filled in", () => {
    const { details, errors } = checkListingForm({ ...EMPTY_FORM, price: "lots", weight: "-1" });
    expect(details).toBeNull();
    expect(errors.map(({ fieldId }) => fieldId)).toEqual(["price", "weight"]);
  });
});

describe("a complete listing", () => {
  it("passes and is tidied", () => {
    expect(findAllProblems(VALID_LISTING_FORM, FRONT_AND_BACK)).toEqual([]);
    expect(checkListingForm(VALID_LISTING_FORM).details).toMatchObject({
      priceCents: 8500,
      packageWeightOz: 48,
      brand: null,
      brandUnknown: true,
      measurements: [
        { name: "pit-to-pit", inches: 20 },
        { name: "shoulders", inches: 17 },
        { name: "sleeve", inches: 24 },
        { name: "length", inches: 27.5 },
      ],
    });
  });

  it("needs every required part, listed in form order", () => {
    expect(findAllProblems(EMPTY_FORM, []).map(({ fieldId }) => fieldId)).toEqual([
      "photo-1",
      "photo-2",
      "name",
      "description",
      "category",
      "era",
      "brand",
      "materials",
      "condition",
      "flaws",
      "price",
      "weight",
    ]);
  });

  it("needs a description for every photo, required or not", () => {
    const problems = findAllProblems(VALID_LISTING_FORM, [1, 2, 3]);
    expect(problems).toEqual([
      { fieldId: "photo-description-3", message: "Describe the photo: Tag." },
    ]);
  });

  it("shows wrong and missing fields together", () => {
    expect(messagesFor({ price: "lots", name: " " })).toEqual([
      "Enter a name.",
      "Enter the price as a number, such as 85 or 85.50.",
    ]);
  });

  it.each([
    ["0.99", ["Enter a price of at least $1."]],
    ["1", []],
    ["10000", []],
    ["10000.01", ["Enter a price of at most $10,000."]],
  ])("checks the price limits for %s", (price, messages) => {
    expect(messagesFor({ price })).toEqual(messages);
  });

  it("asks for the measurements that fit the category", () => {
    expect(messagesFor({ category: "denim" })).toEqual([
      "Enter the measurement: Waist.",
      "Enter the measurement: Rise.",
      "Enter the measurement: Inseam.",
    ]);
    expect(messagesFor({ category: "accessories", measurements: {} })).toEqual([]);
  });

  it("does not accept both an answer and its unknown box", () => {
    expect(messagesFor({ brand: "Levi's" })).toEqual(["Clear the brand, or untick Brand unknown."]);
    expect(messagesFor({ noFlaws: TICKED })).toEqual(["Clear the flaws, or untick No flaws."]);
  });

  it("treats made-up choices as empty", () => {
    expect(messagesFor({ era: "constructor", condition: "mint" })).toEqual([
      "Choose an era, or Unsure.",
      "Choose the condition.",
    ]);
  });
});

it("gives back the same form after saving", () => {
  const { details } = checkListingForm(VALID_LISTING_FORM);
  if (!details) throw new Error("The test form should be valid.");
  expect(checkListingForm(toFormValues(details)).details).toEqual(details);
});
