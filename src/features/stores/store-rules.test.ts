import { expect, it } from "vitest";
import { listFieldErrors } from "@/components/ui/field-errors";
import { EMPTY_STORE_FORM, storeDetailsSchema } from "./store-rules";
import { VALID_STORE_FORM } from "./testing/test-stores";

const findErrors = (changes: Partial<typeof EMPTY_STORE_FORM>) => {
  const result = storeDetailsSchema.safeParse({ ...VALID_STORE_FORM, ...changes });
  return result.success ? [] : listFieldErrors(result.error).map(({ fieldId }) => fieldId);
};

it("tidies the name and tags", () => {
  const details = storeDetailsSchema.parse({
    ...VALID_STORE_FORM,
    name: "  Moonrise   Mercantile ",
    tags: "Western, 70s, , western",
  });
  expect(details.name).toBe("Moonrise Mercantile");
  expect(details.tags).toEqual(["western", "70s"]);
});

it("needs only the name and address", () => {
  expect(findErrors({ bio: "", tags: "", unit: "" })).toEqual([]);
  expect(findErrors(EMPTY_STORE_FORM)).toEqual(["name", "street", "city", "state", "zip"]);
});

it.each([
  ["name", { name: "★★★" }],
  ["name", { name: "x".repeat(51) }],
  ["bio", { bio: "x".repeat(301) }],
  ["tags", { tags: "a, b, c, d, e, f" }],
  ["tags", { tags: "x".repeat(21) }],
  ["state", { state: "ZZ" }],
  ["state", { state: "toString" }],
  ["zip", { zip: "606" }],
])("refuses a wrong %s", (field, changes) => expect(findErrors(changes)).toEqual([field]));
