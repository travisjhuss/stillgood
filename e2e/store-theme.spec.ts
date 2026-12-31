import { expect, type Page } from "@playwright/test";
import { addTestItem, addTestStore } from "@/features/listings/testing/published-items";
import type { StoreTheme } from "@/features/stores/store-theme";
import { STORE_PRESETS, getStorePreset, type StorePresetId } from "@/styles/store-presets";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";
import { createSellerWithStore, uniqueWord } from "./seller-listing";
import { test } from "./test-with-own-address";

const DESKTOP_MIN_WIDTH = 1024;
const PRESET_IDS = Object.keys(STORE_PRESETS) as StorePresetId[];
const PRESET_THEMES = PRESET_IDS.flatMap((preset) => {
  const { palettes, nameFonts } = getStorePreset(preset);
  // Each palette with a different font covers every palette and every font once.
  return Object.keys(palettes).map((palette, index): StoreTheme => ({
    kind: "preset",
    preset,
    palette,
    font: nameFonts[index] ?? "",
  }));
});
const OWN_THEMES: StoreTheme[] = [
  { kind: "own", primary: "#1f5c73", accent: "#e4a11b", font: "shrikhand" },
  // The hardest color to put text on: black and white are nearly as readable.
  { kind: "own", primary: "#008196", accent: null, font: "pacifico" },
];

async function expectGoodPage(page: Page) {
  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);
  await expectLargeTouchTargets(page);
}

/** Adds a store straight to the test database, with featured items and others. */
async function addStore({
  theme = null,
  featured = [],
  others = [],
}: {
  theme?: StoreTheme | null;
  featured?: string[];
  others?: string[];
}) {
  const store = await addTestStore(`Moonrise Mercantile ${uniqueWord()}`, {
    theme,
    bio: "Seventies suede, denim and odd treasures.",
    aestheticTags: ["western", "70s"],
  });
  for (const [index, name] of featured.entries()) {
    await addTestItem(store.id, { name, size: "M", featuredPosition: index + 1 });
  }
  for (const name of others) await addTestItem(store.id, { name });
  return { path: `/stores/${store.slug}`, name: store.name };
}

const featuredSection = (page: Page) => page.getByRole("region", { name: "Featured" });
const shownItem = (page: Page) => featuredSection(page).getByRole("heading", { level: 3 });

// The items have no photo files, so give the browser a small picture instead.
test.beforeEach(async ({ page }) => {
  await page.route("**/_next/image?*", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="3" height="4"><rect width="3" height="4" fill="#a0602c"/></svg>',
    }),
  );
});

for (const theme of [...PRESET_THEMES, ...OWN_THEMES, null]) {
  const label = theme ? Object.values(theme).filter(Boolean).join(" ") : "no style";
  test(`a store is readable and usable: ${label}`, async ({ page }) => {
    const store = await addStore({
      theme,
      featured: ["Fringe jacket", "High-rise denim"],
      others: ["Wool overcoat", "Suede vest"],
    });
    await page.goto(store.path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(store.name);
    await expectGoodPage(page);
  });
}

test("featured items move with the keyboard, around the ends, and only when asked", async ({
  page,
}) => {
  const store = await addStore({
    featured: ["Fringe jacket", "High-rise denim", "Car coat"],
    others: ["Wool overcoat"],
  });
  await page.goto(store.path);
  await expect(shownItem(page)).toHaveText("Fringe jacket");
  await expect(featuredSection(page).getByRole("status")).toHaveText("1 of 3: Fringe jacket");

  const next = page.getByRole("button", { name: "Next featured item" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(shownItem(page)).toHaveText("High-rise denim");
  await expect(featuredSection(page).getByRole("status")).toHaveText("2 of 3: High-rise denim");
  await expect(next).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("Space");
  await expect(shownItem(page)).toHaveText("Fringe jacket");
  await page.getByRole("button", { name: "Previous featured item" }).press("Enter");
  await expect(shownItem(page)).toHaveText("Car coat");
  // Nothing in the section moves by itself.
  const moving = await featuredSection(page).evaluate(
    (section) => section.getAnimations({ subtree: true }).length,
  );
  expect(moving).toBe(0);

  // Featured items are not repeated below.
  await expect(page.getByRole("heading", { name: "More from this store" })).toBeVisible();
  await expect(page.getByRole("listitem").getByRole("heading")).toHaveText(["Wool overcoat"]);
});

test("a swipe moves featured items without opening them, and a click opens one", async ({ page }) => {
  const store = await addStore({ featured: ["Fringe jacket", "High-rise denim"] });
  await page.goto(store.path);
  const photo = featuredSection(page).getByRole("link", { name: "Fringe jacket, $50" });
  await photo.scrollIntoViewIfNeeded();
  const box = await photo.boundingBox();
  if (!box) throw new Error("The featured photo is not shown.");
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const drag = async (distance: number) => {
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x + distance, middle.y, { steps: 5 });
    await page.mouse.up();
  };

  await drag(-80);
  await expect(shownItem(page)).toHaveText("High-rise denim");
  await drag(80);
  await expect(shownItem(page)).toHaveText("Fringe jacket");
  await expect(page).toHaveURL(store.path);

  await photo.click();
  await expect(page).toHaveURL(/\/items\//);
});

test("one featured item has no arrows or count, and none hides the section", async ({ page }) => {
  const one = await addStore({ featured: ["Fringe jacket"] });
  await page.goto(one.path);
  await expect(shownItem(page)).toHaveText("Fringe jacket");
  await expect(featuredSection(page).getByRole("button")).toHaveCount(0);
  await expect(featuredSection(page).getByRole("status")).toHaveCount(0);
  await expect(page.getByText("Racks are empty")).toHaveCount(0);
  await expectGoodPage(page);

  const none = await addStore({ others: ["Wool overcoat"] });
  await page.goto(none.path);
  await expect(featuredSection(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "For sale" })).toBeVisible();
});

test("a desktop shows the featured photo slightly right of center", async ({ page, viewport }) => {
  const width = viewport?.width ?? 0;
  test.skip(width < DESKTOP_MIN_WIDTH, "Phones stack the section");
  const store = await addStore({ featured: ["Fringe jacket", "High-rise denim"] });
  await page.goto(store.path);
  const box = await featuredSection(page).getByRole("img").boundingBox();
  const offset = (box?.x ?? 0) + (box?.width ?? 0) / 2 - width / 2;
  expect(offset).toBeGreaterThan(width * 0.05);
  expect(offset).toBeLessThan(width * 0.2);
});

test("a store's style stays off the marketplace", async ({ page }) => {
  const store = await addStore({ theme: PRESET_THEMES[0], others: ["Wool overcoat"] });
  await page.goto(store.path);
  await expect(page.getByRole("link", { name: "Stillgood", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Wool overcoat" }).click();
  await expect(page).toHaveURL(/\/items\//);
  await expect(page.getByRole("link", { name: "Stillgood", exact: true })).toBeVisible();
  await expect(page.locator("[data-store-shape]")).toHaveCount(0);
  await page.getByRole("link", { name: "Stillgood", exact: true }).click();
  await expect(page).toHaveURL("/");
  await expect(page.locator("[data-store-shape]")).toHaveCount(0);
});

test("a seller styles their store and sees it before and after saving", async ({ page }) => {
  await createSellerWithStore(page, `Store ${uniqueWord()}`);
  await page.getByRole("link", { name: "Style your store" }).click();
  const preview = page.getByRole("region", { name: "Preview" }).locator("[data-store-shape]");
  const choose = (name: string) => page.getByText(name, { exact: true }).click();

  await choose("Goth");
  await expect(preview).toHaveAttribute("data-store-shape", "goth");
  await choose("Violet");
  await choose("EB Garamond");
  await expectGoodPage(page);
  // Arrow keys move between the choices of a group.
  await page.getByRole("radio", { name: "Violet" }).press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Bone" })).toBeChecked();
  await page.getByRole("button", { name: "Save style" }).click();
  await expect(page.getByText("Your style is saved.")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Goth" })).toBeChecked();
  await page.reload();
  await expect(page.getByRole("radio", { name: "Bone" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "EB Garamond" })).toBeChecked();

  await choose("My own colors");
  await page.getByLabel("Primary color").fill("#ffe14d");
  await page.getByLabel("Add an accent color").uncheck();
  await expect(page.getByLabel("Accent color", { exact: true })).toHaveCount(0);
  await expectGoodPage(page);
  await page.getByRole("button", { name: "Save style" }).click();
  await page.getByRole("link", { name: "View your store" }).click();

  // A light color gets black header text.
  const header = page.getByRole("banner");
  await expect(header).toHaveCSS("background-color", "rgb(255, 225, 77)");
  await expect(header).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expectGoodPage(page);
});
