import { expect, it } from "vitest";
import { createStoreSlug } from "./store-slug";

it.each([
  ["Moonrise Mercantile", "moonrise-mercantile"],
  ["  Rosa's  Café & Co.  ", "rosas-cafe-and-co"],
  ["70s / 80s", "70s-80s"],
  ["../admin?x=1", "admin-x-1"],
  ["★ ★", ""],
])("turns %j into %j", (name, slug) => expect(createStoreSlug(name)).toBe(slug));
