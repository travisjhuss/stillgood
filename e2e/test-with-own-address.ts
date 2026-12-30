import { randomInt } from "node:crypto";
import { test as base } from "@playwright/test";

const randomPart = () => randomInt(1, 255);

/**
 * Gives each test its own network address. Sign-in and email requests are rate
 * limited by address, so tests that shared one would block each other.
 */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": `10.${randomPart()}.${randomPart()}.${randomPart()}` });
  },
});
