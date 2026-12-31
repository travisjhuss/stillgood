import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const WCAG_AA_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const MIN_TARGET_PX = 44;

/** Fails if axe finds a WCAG A or AA problem on the page. */
export async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_AA_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

/** Fails if the page is wider than the screen. */
export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}

/** Fails if a visible control is smaller than 44 by 44 pixels. */
export async function expectLargeTouchTargets(page: Page) {
  const tooSmall = await page.evaluate((min) => {
    const controls = document.querySelectorAll("a, button, input, select, textarea");
    return [...controls]
      .map((control) =>
        // Tapping anywhere on the label of a checkbox or radio button works, so measure that.
        control.matches("[type=checkbox], [type=radio]") ? (control.closest("label") ?? control) : control,
      )
      .map((target) => ({ name: target.textContent || target.id, box: target.getBoundingClientRect() }))
      // Hidden controls have no size, and the skip link is 1px until it gets focus.
      .filter(({ box }) => box.width > 1 && (box.width < min || box.height < min))
      .map(({ name, box }) => `${name}: ${box.width} x ${box.height}`);
  }, MIN_TARGET_PX);
  expect(tooSmall).toEqual([]);
}
