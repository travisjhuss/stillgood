import { describe, expect, it } from "vitest";
import { readAppUrl, readTrustedOrigins } from "./app-url";

const VERCEL = {
  VERCEL_PROJECT_PRODUCTION_URL: "stillgood.example",
  VERCEL_BRANCH_URL: "branch.vercel.example",
  VERCEL_URL: "one-off.vercel.example",
};

describe("readAppUrl", () => {
  it("uses the main address in production", () => {
    expect(readAppUrl({ ...VERCEL, VERCEL_ENV: "production" })).toBe("https://stillgood.example");
  });

  it("uses the branch address in previews, so email links never lead to production", () => {
    expect(readAppUrl({ ...VERCEL, VERCEL_ENV: "preview" })).toBe("https://branch.vercel.example");
  });

  it("uses localhost everywhere else", () => {
    expect(readAppUrl({})).toBe("http://localhost:3000");
    expect(readAppUrl({ APP_URL: "http://localhost:3100" })).toBe("http://localhost:3100");
  });
});

it("trusts the deployment's own addresses and nothing else", () => {
  expect(readTrustedOrigins({ ...VERCEL, VERCEL_ENV: "preview" })).toEqual([
    "https://branch.vercel.example",
    "https://one-off.vercel.example",
  ]);
});
