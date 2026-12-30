import { expect } from "@playwright/test";
import { waitForEmailLink } from "../src/lib/email/testing/local-emails";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";
import { createSeller, newSeller, submitSignIn, submitSignUp } from "./seller-account";
import { test } from "./test-with-own-address";

for (const [path, heading] of [
  ["/sign-in", "Sign in"],
  ["/sell/account", "Open a store"],
  ["/forgot-password", "Reset password"],
  ["/reset-password?token=sample", "New password"],
  ["/reset-password?error=INVALID_TOKEN", "Link expired"],
  ["/confirm-email?error=TOKEN_EXPIRED", "Link expired"],
  ["/confirm-email", "Almost there"],
] as const) {
  test(`${path} is accessible and fits the screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expectNoAxeViolations(page);
    await expectNoSidewaysScroll(page);
    await expectLargeTouchTargets(page);
  });
}

test("centers the form under the header", async ({ page, viewport }) => {
  await page.goto("/sign-in");
  const form = await page.getByRole("main").locator("form").boundingBox();
  const spaceRight = viewport!.width - (form!.x + form!.width);
  // A scroll bar can shift the middle by a few pixels.
  expect(Math.abs(form!.x - spaceRight)).toBeLessThan(20);
});

test("lists sign-up mistakes, links them to fields and keeps what was typed", async ({ page }) => {
  await submitSignUp(page, { email: "seller@example", username: "no spaces", password: "short" });

  const summary = page.getByRole("alert").filter({ hasText: "Fix these to continue" });
  await expect(summary.getByRole("link")).toHaveCount(3);
  await expect(page.getByLabel("Email")).toHaveValue("seller@example");
  await expect(page.getByLabel("Username")).toHaveValue("no spaces");
  await expectNoAxeViolations(page);

  await summary.getByRole("link").first().click();
  await expect(page.getByLabel("Email")).toBeFocused();
});

test("explains that sign-ups are limited for now", async ({ page }) => {
  await submitSignUp(page, { ...newSeller(), email: "stranger@example.org" });
  await expect(page.getByText("Sign-ups are limited while Stillgood is being built.")).toBeVisible();
});

test("moves focus to the new heading once the email is sent, and can resend", async ({ page }) => {
  await submitSignUp(page, newSeller());
  const heading = page.getByRole("heading", { level: 1, name: "Check your email" });
  await expect(heading).toBeFocused();
  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);

  await page.getByRole("button", { name: "Send it again" }).click();
  await expect(page.getByText("Sent again. Use the newest email.")).toBeVisible();
});

test("signs in, stays signed in and signs out", async ({ page, viewport }) => {
  const seller = await createSeller(page);
  const isDesktop = (viewport?.width ?? 0) >= 768;
  const signOut = async () => {
    if (!isDesktop) await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("dialog")).toBeHidden();
  };
  await signOut();
  await page.goto("/sell/store");
  await expect(page).toHaveURL("/sign-in");

  await submitSignIn(page, { ...seller, password: "wrong-password" });
  await expect(page.getByText("That email and password do not match.")).toBeVisible();
  await expectNoAxeViolations(page);

  await submitSignIn(page, seller);
  await expect(page).toHaveURL("/sell/store");
  await page.goto("/sign-in");
  await expect(page).toHaveURL("/sell/store");
});

test("asks for confirmation when signing in too early", async ({ page }) => {
  const seller = newSeller();
  await submitSignUp(page, seller);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
  await submitSignIn(page, seller);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email");
});

test("resets a password from the emailed link, once", async ({ page }) => {
  const seller = await createSeller(page);
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(seller.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If that email has an account, a link is on its way.")).toBeVisible();

  const link = await waitForEmailLink(seller.email, "Reset your Stillgood password");
  await page.goto(link);
  await page.getByLabel("New password").fill("another-test-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("Your new password is saved.")).toBeVisible();

  await page.goto(link);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Link expired");

  await submitSignIn(page, { ...seller, password: "another-test-password" });
  await expect(page).toHaveURL("/sell/store");
});

test("slows down repeated sign-in tries", async ({ page }) => {
  const stranger = { email: newSeller().email, password: "wrong-password" };
  await expect(async () => {
    await submitSignIn(page, stranger);
    await expect(page.getByText("Too many tries.")).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 20_000, intervals: [0] });
});
