import { expect, type Page } from "@playwright/test";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";
import {
  addPhoto,
  createSellerWithStore,
  drawPhoto,
  fillListingDetails,
  uniqueWord,
} from "./seller-listing";
import { test } from "./test-with-own-address";

// Each test signs up a seller first, and the first one goes through every page.
test.slow();

const MIN_PHOTO_HEIGHT_PX = 300;
const SAVED_WIDTH = 1200;
const SAVED_HEIGHT = 1600;

async function expectGoodPage(page: Page) {
  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);
  await expectLargeTouchTargets(page);
}

test("a seller publishes an item, a visitor finds it, and the seller removes it", async ({
  page,
  browser,
}) => {
  const word = uniqueWord();
  const storeName = `Store ${word}`;
  const itemName = `Suede ${word} jacket`;
  await createSellerWithStore(page, storeName);
  await expectGoodPage(page);

  await page.getByRole("button", { name: "List an item" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("New listing");
  await expectGoodPage(page);

  // Everything missing is listed, and each entry leads to its field.
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByRole("alert").getByRole("link")).toHaveCount(12);
  await page.getByRole("link", { name: "Add a front photo." }).click();
  await expect(page.locator("#photo-1")).toBeFocused();
  await expectGoodPage(page);

  await addPhoto(page, "Front", "#a0602c");
  await addPhoto(page, "Back", "#7a4a22");
  await fillListingDetails(page, itemName);
  await expectGoodPage(page);
  await page.getByLabel("Price, USD").fill("85 dollars");
  await page.getByRole("button", { name: "Preview" }).click();

  // One mistake keeps the photos and everything else that was typed.
  await expect(page.getByRole("alert").getByRole("link")).toHaveText([
    "Enter the price as a number, such as 85 or 85.50.",
  ]);
  await expect(page.getByLabel("Category")).toHaveValue("outerwear");
  await expect(page.getByLabel("Pit to pit")).toHaveValue("20");
  await expect(page.getByLabel("Brand unknown")).toBeChecked();
  await expect(page.getByLabel("Describe the photo: Front")).toHaveValue("Front of a tan jacket");
  await page.getByLabel("Price, USD").fill("85");
  await page.getByRole("button", { name: "Preview" }).click();

  await expect(page.getByText("This is a preview.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(itemName);
  await expectGoodPage(page);

  // Nobody else can see the draft or its form.
  const visitorContext = await browser.newContext({ viewport: page.viewportSize() });
  const visitor = await visitorContext.newPage();
  const draftPath = new URL(page.url()).pathname;
  const itemPath = draftPath.replace("/sell/listings/", "/items/").replace("/preview", "");
  expect((await visitor.goto(itemPath))?.status()).toBe(404);
  await visitor.goto(draftPath);
  await expect(visitor).toHaveURL("/sign-in");

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(itemPath);

  // A visitor searches for it and opens it.
  await visitor.goto("/");
  await visitor.getByRole("searchbox", { name: "Search" }).fill(word);
  await visitor.getByRole("button", { name: "Search" }).click();
  await expect(visitor.getByText("1 piece", { exact: true })).toBeVisible();
  await expectGoodPage(visitor);
  await visitor.getByRole("link", { name: itemName }).click();
  await expect(visitor).toHaveURL(itemPath);
  await expect(visitor).toHaveTitle(`${itemName} | Stillgood`);
  await expect(visitor.getByText("$85")).toBeVisible();
  await expect(visitor.getByRole("button", { name: "Buy now" })).toBeVisible();
  await expectGoodPage(visitor);

  // The photo is large, and the buttons switch between photos.
  const photo = visitor.getByRole("article").getByRole("img");
  expect((await photo.boundingBox())?.height).toBeGreaterThan(MIN_PHOTO_HEIGHT_PX);
  await expect(photo).toHaveAccessibleName("Front of a tan jacket");
  await visitor.getByRole("button", { name: "Back photo" }).click();
  await expect(photo).toHaveAccessibleName("Back of a tan jacket");
  await expect(visitor.getByRole("button", { name: "Back photo" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // The store appears in the list, with its item on its own page.
  await visitor.goto("/stores");
  await expectGoodPage(visitor);
  await visitor.getByRole("link", { name: storeName }).click();
  await expect(visitor.getByRole("link", { name: itemName })).toBeVisible();
  await expectGoodPage(visitor);

  // The seller features it, and it moves to the top of the store.
  await page.goto("/sell");
  await page.getByRole("button", { name: `Feature ${itemName}` }).click();
  await expect(page.getByText("Published · Featured")).toBeVisible();
  await expect(page.getByRole("button", { name: `Stop featuring ${itemName}` })).toBeFocused();
  await expectGoodPage(page);
  await visitor.reload();
  await expect(visitor.getByRole("region", { name: "Featured" })).toContainText(itemName);

  // Removing asks first, and keeping it is the choice with focus.
  await page.getByRole("button", { name: `Sold elsewhere, remove ${itemName}` }).click();
  await expect(page.getByRole("button", { name: "Keep it" })).toBeFocused();
  await expectGoodPage(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Sold elsewhere, remove/ })).toBeFocused();
  await page.getByRole("button", { name: /^Sold elsewhere, remove/ }).click();
  await page.getByRole("button", { name: "Remove item" }).click();
  await expect(page.getByText("Nothing is listed yet.")).toBeVisible();
  expect((await visitor.goto(itemPath))?.status()).toBe(404);
  await visitor.goto("/stores");
  await expect(visitor.getByRole("link", { name: storeName })).toHaveCount(0);
  await visitorContext.close();
});

test("a draft keeps its photos and gaps, and can be deleted", async ({ page }) => {
  await createSellerWithStore(page, `Store ${uniqueWord()}`);
  await page.getByRole("button", { name: "List an item" }).click();

  // A file that is not a photo gets an explanation.
  await page.locator("#photo-1").setInputFiles({
    name: "photo.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("not a photo"),
  });
  await expect(page.getByText("This browser cannot open that file.")).toBeVisible();

  await addPhoto(page, "Front", "#0e7c7b");
  await page.getByLabel("Name", { exact: true }).fill("Half finished coat");
  await page.getByLabel("Category").selectOption("Shoes");
  await expect(page.getByLabel("Insole length")).toBeVisible();
  await page.getByRole("button", { name: "Save draft" }).click();
  // The message is at the top, so the page moves there from the button below.
  await expect(page.getByText("Your draft is saved.")).toBeInViewport();
  await expect(page.getByLabel("Category")).toHaveValue("shoes");

  await page.reload();
  await expect(page.getByLabel("Describe the photo: Front")).toHaveValue("Front of a tan jacket");
  const size = await page.evaluate(async () => {
    const shown = document.querySelector<HTMLImageElement>("form img");
    const address = new URL(shown?.src ?? "").searchParams.get("url") ?? "";
    const file = await createImageBitmap(await (await fetch(address)).blob());
    return { width: file.width, height: file.height };
  });
  expect(size).toEqual({ width: SAVED_WIDTH, height: SAVED_HEIGHT });

  await page.getByRole("button", { name: "Remove photo: Front" }).click();
  await expect(page.getByLabel("Describe the photo: Front")).toHaveCount(0);
  await page.locator("#photo-1").setInputFiles(await drawPhoto(page, "#7e6bb5"));
  await expect(page.getByLabel("Describe the photo: Front")).toHaveValue("");

  await page.goto("/sell");
  await page.getByRole("button", { name: "Delete draft Half finished coat" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete draft" }).click();
  await expect(page.getByText("No drafts.")).toBeVisible();
});
