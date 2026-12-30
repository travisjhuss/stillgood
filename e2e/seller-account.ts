import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { waitForEmailLink } from "../src/lib/email/testing/local-emails";

const PASSWORD = "only-for-tests";

/** Makes account details that no other test uses, all within the one-inbox email limit. */
export function newSeller() {
  const tag = randomUUID().slice(0, 8);
  return { email: `seller+${tag}@example.com`, username: `Seller_${tag}`, password: PASSWORD };
}

type Seller = ReturnType<typeof newSeller>;

/** Fills in and sends the account form. */
export async function submitSignUp(page: Page, { email, username, password }: Seller) {
  await page.goto("/sell/account");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
}

/** Fills in and sends the sign-in form. */
export async function submitSignIn(page: Page, { email, password }: Omit<Seller, "username">) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).and(page.locator("main button")).click();
}

/** Signs up and opens the emailed link, ending on the store form. */
export async function createSeller(page: Page): Promise<Seller> {
  const seller = newSeller();
  await submitSignUp(page, seller);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
  await page.goto(await waitForEmailLink(seller.email, "Confirm your email for Stillgood"));
  await expect(page).toHaveURL("/sell/store");
  return seller;
}
