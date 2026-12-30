import { expect, it } from "vitest";
import { countPanelFilters, readShopParams, shopPath, withCategory } from "./shop-filters";

it("keeps only the parts of an address that mean something", () => {
  expect(
    readShopParams({
      q: " suede ",
      category: "denim",
      "waist-min": "28",
      "pit-to-pit-min": "20",
      era: "",
      page: ["1", "2"],
      other: "x",
    }),
  ).toEqual({ q: "suede", category: "denim", "waist-min": "28" });
});

it("drops measurements and the page when the category changes", () => {
  const params = { q: "suede", category: "denim", "waist-min": "28", page: "3", era: "1970s" };
  expect(withCategory(params, "dresses")).toEqual({
    q: "suede",
    era: "1970s",
    category: "dresses",
  });
  expect(shopPath(withCategory(params, null))).toBe("/?q=suede&era=1970s");
  expect(shopPath({})).toBe("/");
});

it("counts only what is set inside the panel", () => {
  const params = { q: "suede", category: "denim", "waist-min": "28", sort: "newest", era: "1970s" };
  expect(countPanelFilters(params)).toBe(2);
});
