import { randomInt } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { createSeller } from "./seller-account";

const LETTERS = "bcdfghjklmnpqrstvwxz";

/** Makes a word no other test uses. Letters only, so search treats it as one word. */
export function uniqueWord(): string {
  return Array.from({ length: 10 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
}

/** Signs up a new seller and creates their store, ending on their store page. */
export async function createSellerWithStore(page: Page, storeName: string) {
  await createSeller(page);
  await page.getByLabel("Store name").fill(storeName);
  await page.getByLabel("Bio").fill("Suede, denim and odd treasures.");
  await page.getByLabel("Ship-from street address").fill("100 Example Street");
  await page.getByLabel("City").fill("Chicago");
  await page.getByLabel("State").selectOption("Illinois");
  await page.getByLabel("ZIP code").fill("60601");
  await page.getByRole("button", { name: "Create store" }).click();
  await expect(page).toHaveURL("/sell/store/style");
  await page.getByRole("link", { name: "Skip for now" }).click();
  await expect(page).toHaveURL("/sell");
}

/** Draws a photo file in the browser, larger than the app keeps. */
export async function drawPhoto(page: Page, color: string) {
  const data = await page.evaluate((fill) => {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 3200;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas.");
    context.fillStyle = "#e8e4dc";
    context.fillRect(0, 0, 2400, 3200);
    context.fillStyle = fill;
    context.fillRect(600, 500, 1200, 2200);
    return canvas.toDataURL("image/png").split(",")[1] ?? "";
  }, color);
  return { name: "photo.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}

/** Adds a photo in one place on the listing form and describes it. */
export async function addPhoto(page: Page, label: "Front" | "Back" | "Tag", color: string) {
  await page.getByLabel(new RegExp(`^\\+?${label}`)).setInputFiles(await drawPhoto(page, color));
  const description = page.getByLabel(`Describe the photo: ${label}`);
  await description.fill(`${label} of a tan jacket`);
}

/** Fills in everything on the listing form except the photos. */
export async function fillListingDetails(page: Page, name: string) {
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Description", { exact: true }).fill("Tan suede, long back fringe.");
  await page.getByLabel("Category").selectOption("Outerwear");
  await page.getByLabel("Era", { exact: true }).selectOption("1970s");
  await page.getByLabel("Size on tag").fill("M");
  await page.getByLabel("Brand unknown").check();
  await page.getByLabel("Materials").fill("Suede");
  await page.getByLabel("Pit to pit").fill("20");
  await page.getByLabel("Shoulders").fill("17");
  await page.getByLabel("Sleeve").fill("24");
  await page.getByLabel("Length").fill("27.5");
  await page.getByLabel("Overall").selectOption("Good");
  await page.getByLabel("Flaws", { exact: true }).fill("Light darkening at the cuffs");
  await page.getByLabel("Price, USD").fill("85");
  await page.getByLabel("Weight, lb").fill("3");
}
